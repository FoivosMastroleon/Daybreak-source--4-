// @ts-nocheck
// Procedural animation for the rigged characters: walk/run cycles driven by distance (no foot sliding),
// idle breathing and blinking, jump (crouch > air > land), fight guard, punches, weapon swings, kicks,
// hurt, knock-down, dodge and riding.

import { animateBeast } from './beasts';
import { emote } from './emo';

export interface AnimState {
  mode: 'idle' | 'walk' | 'run' | 'guard' | 'attack' | 'windup' | 'hurt' | 'down' | 'dodge' | 'aim' | 'special' | 'ride' | 'throw' | 'swing' | 'yoga' | 'emote' | 'jkick' | 'grab' | 'knee' | 'held' | 'thrown' | 'floor' | 'skate';
  phase: number;     // gait phase (radians), advance by distance
  t: number;         // time in current action
  dur: number;       // action duration
  combo: number;     // 1..3 for punches
  jump: number;      // -1 = grounded, else 0..1 progress
  talk?: boolean;    // mouth + gestures in close-ups
  say?: number;      // 0..1: how far open the mouth is right now (follows the voice); left out = quiet small talk
  smoke?: number;    // 0..1: hand to mouth (or leaning over the bong)
  smokeBong?: boolean;
  climbZ?: number; swing?: number;
  climb?: boolean;    // on a ladder: hands and feet alternate
  sitK?: number; sitPose?: number; sitUp?: boolean; carry?: number;   // sitting down 0..1, which way he sits, on the way up
  fall?: boolean; crumple?: number; fly?: number; flyMove?: boolean; flyFast?: boolean; flyDown?: number; bank?: number; fv?: number;
  speed: number;     // ground speed (units/s) for gait blending
  time: number;      // free-running clock
  seed: number;
}
export function newAnim(seed = Math.random() * 100): AnimState { return { mode: 'idle', phase: 0, t: 0, dur: 1, combo: 1, jump: -1, speed: 0, time: seed, seed }; }

const J = ['bodyY', 'bodyX', 'pelvisY', 'spineX', 'spineY', 'spineZ', 'hipX0', 'hipX1', 'hipZ0', 'hipZ1', 'knee0', 'knee1', 'ankle0', 'ankle1', 'shX0', 'shX1', 'shZ0', 'shZ1', 'el0', 'el1', 'neckX', 'neckY', 'lie', 'pitch', 'roll'];
/** joints that trail behind the rest when nothing is urgent (never in a fight) */
const LAG: Record<string, number> = { neckX: 11, neckY: 8, spineZ: 9, el0: 17, el1: 17, shZ0: 14, shZ1: 14 };
export const FILM = { on: false };
const cur = new WeakMap<any, Record<string, number>>();
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const ease = (u: number) => u * u * (3 - 2 * u);

/** the mouth eases towards what he's saying. Small talk in the street: a few soft syllables, then a pause */
function lips(k: any, A: AnimState, dt: number) { const t = A.time, idle = Math.sin(t * 0.8 + A.seed) > -0.2 ? 0.5 * Math.max(0, Math.sin(t * 9 + 1.7 * Math.sin(t * 2.3))) : 0, want = A.talk ? A.say ?? idle : 0; return (k.mo || 0) + (want - (k.mo || 0)) * Math.min(1, dt * 15); }
export function animate(k: any, A: AnimState, dt: number) {
  A.time += dt;
  if (k.beast) return animateBeast(k, A, dt);
  if (k.kind === 'dog') return animateDog(k, A, dt);
  const T: Record<string, number> = Object.fromEntries(J.map(j => [j, 0]));
  const tm = A.time, br = Math.sin(tm * 2.1 + A.seed);
  // ---- base: idle ----
  T.spineX = -0.02 + 0.012 * br; T.shZ0 = -0.07 - 0.01 * br; T.shZ1 = 0.07 + 0.01 * br; T.el0 = T.el1 = 0.18; T.knee0 = T.knee1 = -0.04; T.ankle0 = T.ankle1 = 0.03;
  T.neckY = 0.3 * Math.sin(tm * 0.37 + A.seed) * Math.max(0, Math.sin(tm * 0.11 + A.seed * 3)); T.neckX = 0.03 * br;
  T.pelvisY = 0.03 * Math.sin(tm * 0.5 + A.seed);
  { const w = Math.sin(tm * 0.43 + A.seed * 2); T.spineZ = 0.018 * w; T.spineY = 0.03 * Math.sin(tm * 0.31 + A.seed); T.shX0 = 0.03 * br + 0.02 * w; T.shX1 = 0.03 * br - 0.02 * w; T.el0 = 0.18 + 0.05 * w; T.el1 = 0.18 - 0.05 * w; }   // nobody stands like a post
  const m = A.mode; if (FILM.on) T.neckY *= 0.3;   // on film nobody looks out of the picture
  // ---- gaits ----
  if (m === 'walk' || m === 'run') {
    k.gait = (k.gait ?? (m === 'run' ? 1 : 0)) + ((m === 'run' ? 1 : 0) - (k.gait ?? 0)) * Math.min(1, dt * 9); const run = k.gait, p = A.phase;   // walking turns into running, it doesn't switch
    const hipA = 0.55 + 0.35 * run, kneeA = 1.0 + 0.7 * run, shA = 0.55 + 0.4 * run;
    for (const i of [0, 1]) {
      const q = p + i * Math.PI, s = Math.sin(q), c = Math.cos(q);
      T['hipX' + i] = hipA * s + 0.08;
      T['knee' + i] = -(0.15 + kneeA * Math.max(0, c) * (0.6 + 0.4 * Math.max(0, s + 0.3)));
      T['ankle' + i] = 0.35 * Math.max(0, -c) - 0.2 * Math.max(0, c) + 0.16 * Math.max(0, Math.sin(q - 0.5)) * Math.max(0, -c) - (0.18 + 0.14 * run) * Math.max(0, -s) * Math.max(0, c + 0.4);   // heel first, off the toes
      const j = 1 - i;
      T['shX' + j] = -shA * s; T['el' + j] = 0.9 + 0.6 * run + 0.25 * Math.max(0, -s);
    }
    T.shZ0 = -0.12; T.shZ1 = 0.12;
    T.bodyY = (0.035 + 0.035 * run) * Math.abs(Math.cos(p)) - 0.03 * run;
    T.spineX = -0.1 - 0.16 * run; T.pelvisY = (0.14 + 0.06 * run) * Math.sin(p); T.spineY = -(0.2 + 0.06 * run) * Math.sin(p);
    T.neckX = 0.08 + 0.12 * run + 0.025 * Math.cos(2 * p); T.neckY = 0.12 * Math.sin(p);
    T.spineZ = (0.045 - 0.015 * run) * Math.cos(p); T.shZ0 -= 0.05 * run * (0.5 + 0.5 * Math.sin(p)); T.shZ1 += 0.05 * run * (0.5 - 0.5 * Math.sin(p));   // weight over the leg he stands on; the head stays level
  }
  // ---- fight guard (also the base for fight actions) ----
  const guard = () => { const b = Math.sin(tm * 7) * 0.025; T.shX0 = T.shX1 = 0.55; T.el0 = T.el1 = 2.0; T.shZ0 = -0.22; T.shZ1 = 0.22; T.knee0 = T.knee1 = -0.32; T.hipX0 = T.hipX1 = 0.16; T.ankle0 = T.ankle1 = 0.16; T.spineX = -0.1; T.spineY = 0.25; T.bodyY = -0.05 + b; T.neckX = 0.1; T.neckY = -0.2; T.hipX0 += 0.18; T.hipX1 -= 0.05; };
  if (m === 'guard') { guard(); if ((A as any).block) { const s = Math.sin(tm * 9) * 0.02; T.shX0 = T.shX1 = 1.18 + s; T.el0 = T.el1 = 2.28; T.shZ0 = 0.2; T.shZ1 = -0.2; T.spineX = -0.2; T.spineY = 0; T.neckX = 0.24; T.neckY = 0; T.bodyY = -0.1; T.knee0 = T.knee1 = -0.5; T.hipX0 = T.hipX1 = 0.3; } }   // forearms up in front of the face
  if (m === 'attack' || m === 'swing' || m === 'throw') {
    guard();
    const u = clamp01(A.t / Math.max(0.05, A.dur));
    const out = u < 0.22 ? ease(u / 0.22) * -0.3 : u < 0.55 ? ease((u - 0.22) / 0.33) : 1 - ease((u - 0.55) / 0.45);
    if (m === 'swing') { // overhead weapon swing with the right arm
      const a = u < 0.3 ? ease(u / 0.3) : 1 - ease(clamp01((u - 0.3) / 0.25)) * 0 ;
      const down = u < 0.3 ? 0 : ease(clamp01((u - 0.3) / 0.25));
      T.shX1 = 0.5 + a * 2.2 - down * 2.4; T.el1 = 0.3 + (1 - down) * 0.6; T.shZ1 = 0.25;
      T.spineY = 0.25 + 0.5 * down - 0.3 * a; T.spineX = -0.1 - 0.25 * down; T.bodyY = -0.05 - 0.08 * down;
    } else if (m === 'throw') {
      const back = u < 0.35 ? ease(u / 0.35) : 1 - ease(clamp01((u - 0.35) / 0.2));
      T.shX1 = 0.6 - back * 1.6 + (u > 0.35 ? ease(clamp01((u - 0.35) / 0.2)) * 1.4 : 0); T.el1 = 1.2 - (u > 0.35 ? 1.0 : 0); T.spineY = 0.25 - back * 0.5 + (u > 0.35 ? 0.6 : 0);
    } else {
      const c = A.combo;
      if (c === 2) { T.shX0 = 0.55 + out * 1.0; T.el0 = 2.0 - out * 1.85; T.spineY = 0.25 - out * 0.7; T.hipX0 += out * 0.1; }
      else if (c === 3) { T.shX1 = 0.55 + out * 0.8; T.shZ1 = 0.22 + out * 0.9; T.el1 = 2.0 - out * 0.6; T.spineY = 0.25 + out * 0.9; T.bodyY += out * 0.08; T.knee0 -= out * 0.2; }
      else { T.shX1 = 0.55 + out * 1.05; T.el1 = 2.0 - out * 1.9; T.spineY = 0.25 + out * 0.55; T.hipX1 -= out * 0.1; }
      T.spineX -= out * 0.12;
    }
  }
  if (m === 'special') { // front kick
    guard(); const u = clamp01(A.t / Math.max(0.05, A.dur)), out = u < 0.3 ? ease(u / 0.3) : 1 - ease(clamp01((u - 0.55) / 0.45));
    T.hipX1 = 0.1 + out * 1.6; T.knee1 = -1.4 + out * 1.3; T.ankle1 = -0.3 * out; T.spineX = -0.1 + out * 0.3; T.knee0 = -0.2; T.hipX0 = -0.05; T.shZ0 = -0.22 - out * 0.4; T.shZ1 = 0.22 + out * 0.4;
  }
  if (m === 'jkick') {   // flying kick: the front leg straight out, the other folded under, arms flung back for balance
    guard(); const u = clamp01(A.t / 0.12);
    T.hipX1 = 0.2 + 1.35 * u; T.knee1 = -1.5 + 1.45 * u; T.ankle1 = -0.45 * u; T.hipX0 = 0.9; T.knee0 = -1.9; T.ankle0 = 0.3; T.spineX = 0.12 * u; T.spineY = 0.35; T.shX0 = 0.2; T.shX1 = 0.3; T.shZ0 = -0.95; T.shZ1 = 0.85; T.el0 = T.el1 = 0.5; T.neckX = -0.1;
  }
  if (m === 'grab' || m === 'knee') {   // both hands on his collar
    T.shX0 = T.shX1 = 1.3; T.el0 = T.el1 = 1.05; T.shZ0 = 0.08; T.shZ1 = -0.08; T.spineX = -0.12; T.knee0 = T.knee1 = -0.28; T.hipX0 = T.hipX1 = 0.18; T.bodyY = -0.04;
    if (m === 'knee') { T.hipX1 = 1.5; T.knee1 = -1.7; T.spineX = -0.28; T.shX0 = T.shX1 = 1.05; T.el0 = T.el1 = 1.4; T.bodyY = 0.02; }
  }
  if (m === 'held') {   // lifted by the collar, kicking
    const w = Math.sin(tm * 19), w2 = Math.sin(tm * 23 + 1);
    T.shX0 = 1.0 + 0.35 * w; T.shX1 = 1.0 - 0.35 * w; T.el0 = T.el1 = 1.6; T.shZ0 = -0.3; T.shZ1 = 0.3; T.spineX = 0.18; T.neckX = 0.35; T.hipX0 = 0.3 + 0.35 * w2; T.hipX1 = 0.3 - 0.35 * w2; T.knee0 = T.knee1 = -0.6; T.ankle0 = T.ankle1 = -0.3;
  }
  if (m === 'thrown') {   // flat in the air, arms and legs everywhere
    const w = Math.sin(tm * 21); T.lie = 1.25; T.shZ0 = -1.5 - 0.3 * w; T.shZ1 = 1.5 + 0.3 * w; T.shX0 = T.shX1 = 0.4; T.el0 = T.el1 = 0.5; T.hipX0 = 0.5 + 0.3 * w; T.hipX1 = 0.2 - 0.3 * w; T.knee0 = T.knee1 = -0.7; T.neckX = -0.3;
  }
  if (m === 'floor') {   // down, a beat on the ground, back up on one knee
    const d = Math.max(0.5, A.dur || 1), up = clamp01((A.t - (d - 0.42)) / 0.42), lie = ease(clamp01(A.t / 0.18)) * (1 - ease(up));
    T.lie = lie * Math.PI / 2; T.shZ0 = -1.2 * lie; T.shZ1 = 1.1 * lie; T.el0 = T.el1 = 0.5; T.knee0 = -0.5 - 1.3 * Math.sin(up * Math.PI); T.knee1 = -0.2 - 0.6 * Math.sin(up * Math.PI); T.hipX0 = 0.4 + 1.2 * Math.sin(up * Math.PI); T.bodyY = -0.3 * Math.sin(up * Math.PI); T.neckX = -0.2 * lie;
  }
  // on the board: sideways, knees soft, arms out, eyes where he's going. Every now and then the back foot goes down and pushes
  if (m === 'skate') {
    const P = A.push || 0, sd = (A.stand ?? 1.3) / 1.36, w = Math.sin(tm * 2.6 + A.seed) * 0.035, air = A.jump >= 0, tr = A.trick || 0, k = 0.62 + (air ? 0.5 * Math.sin(Math.min(1, A.jump) * Math.PI) : 0) + tr * 0.25;
    T.hipX0 = T.hipX1 = 0.44 * k; T.knee0 = T.knee1 = -1.05 * k; T.ankle0 = T.ankle1 = 0.5 * k; T.hipZ0 = -0.42 * sd; T.hipZ1 = 0.42 * sd; T.bodyY = -0.17 * k - 0.02; T.spineX = -0.22 * k; T.spineY = 0.25 * sd; T.neckX = 0.1; T.neckY = 0.95 * sd;
    T.shZ0 = -1.0 - 0.35 * tr + w; T.shZ1 = 0.95 + 0.35 * tr + w; T.shX0 = 0.15; T.shX1 = 0.05; T.el0 = 0.5; T.el1 = 0.55;
    if (P > 0 && !air) { const s = Math.sin(P * Math.PI), q = Math.cos(P * Math.PI); T.hipX1 += s * 0.9 * q - 0.1 * s; T.knee1 = -1.05 * k * (1 - s) - 0.18 * s; T.hipX0 += 0.16 * s; T.knee0 -= 0.25 * s; T.hipZ1 *= 1 - s; T.bodyY -= 0.07 * s; T.spineX -= 0.22 * s; T.shX0 = -0.5 * q * s; T.shX1 = 0.6 * q * s; T.neckX += 0.15 * s; }
  }
  if (m === 'windup') { guard(); const sh = Math.sin(tm * 40) * 0.03; T.shX1 = -0.7 + sh; T.el1 = 1.7; T.spineY = -0.3; T.knee0 = T.knee1 = -0.55; T.hipX0 = T.hipX1 = 0.35; T.bodyY = -0.12; }
  if (m === 'aim') { guard(); T.shX1 = 1.5; T.el1 = 0.05; T.shZ1 = 0.05; T.shX0 = 1.35; T.el0 = 0.4; T.shZ0 = 0.25; T.spineY = 0.3; }
  if (m === 'hurt') {
    const u = clamp01(A.t / Math.max(0.05, A.dur)), f = Math.sin(Math.min(1, u * 1.6) * Math.PI) * (1 - u * 0.4);
    T.spineX = 0.1 + 0.45 * f; T.neckX = 0.35 * f; T.shX0 = T.shX1 = 0.3 - 0.5 * f; T.shZ0 = -0.3 - 0.4 * f; T.shZ1 = 0.3 + 0.4 * f; T.el0 = T.el1 = 0.8; T.knee0 = T.knee1 = -0.35 * f - 0.1; T.hipX0 = T.hipX1 = 0.2 * f; T.bodyY = -0.06 * f;
  }
  if (m === 'down') {
    const u = clamp01(A.t / 0.35);
    T.lie = ease(u) * Math.PI / 2; T.shZ0 = -1.2; T.shZ1 = 1.1; T.shX0 = 0.2; T.el0 = 0.4; T.el1 = 0.7; T.knee0 = -0.5; T.knee1 = -0.15; T.hipX0 = 0.4; T.neckX = -0.2; T.neckY = 0.5;
  }
  // dodge = a low forward roll: he dives into it hands first, goes over the shoulder in a ball, and comes out in a running step
  if (m === 'dodge') {
    const u = clamp01(A.t / Math.max(0.05, A.dur)), S = (a: number, b: number) => ease(clamp01((u - a) / (b - a))), dive = S(0, 0.16) * (1 - S(0.2, 0.38)), tuck = S(0.12, 0.34) * (1 - S(0.66, 0.92)), out = S(0.7, 0.95);
    T.spineX = -0.5 * dive - 0.95 * tuck - 0.2 * out; T.neckX = 0.1 * dive - 0.6 * tuck + 0.1 * out; T.spineY = 0.22 * tuck;
    T.shX0 = 2.2 * dive + 1.35 * tuck + 0.5 * out; T.shX1 = 1.9 * dive + 1.35 * tuck - 0.5 * out; T.el0 = 0.35 * dive + 1.7 * tuck + 1.0 * out; T.el1 = 0.35 * dive + 1.7 * tuck + 1.0 * out; T.shZ0 = -0.16 - 0.1 * tuck; T.shZ1 = 0.16 + 0.1 * tuck;
    T.hipX0 = 0.75 * dive + 1.95 * tuck + 0.85 * out; T.hipX1 = -0.35 * dive + 1.85 * tuck - 0.25 * out; T.knee0 = -1.1 * dive - 2.2 * tuck - 0.95 * out; T.knee1 = -0.5 * dive - 2.2 * tuck - 0.4 * out; T.ankle0 = T.ankle1 = 0.35 * tuck;
    T.bodyY = -0.2 * dive - 0.12 * out;
  }
  if (m === 'ride') { T.hipX0 = T.hipX1 = 1.45; T.hipZ0 = -0.15; T.hipZ1 = 0.15; T.knee0 = T.knee1 = -1.55; T.ankle0 = T.ankle1 = 0.2; T.shX0 = T.shX1 = 1.05; T.el0 = T.el1 = 0.45; T.shZ0 = -0.15; T.shZ1 = 0.15; T.spineX = -0.3; T.bodyY = -0.35; T.neckX = 0.25; }
  // ---- yoga: 1 the tree, 2 the warrior, 3 the lotus. speed carries how badly it's going (-1..1) ----
  if (m === 'yoga') { const w = (A as any).wob || 0, s = Math.sin(tm * 1.3) * 0.03 + Math.sin(tm * 9) * 0.05 * Math.abs(w), c = A.combo;
    if (c === 2) { T.pitch = -1.12 + s; T.hipX0 = 1.14 - s; T.knee0 = -0.1; T.hipX1 = 0.02; T.knee1 = -0.02; T.shX0 = T.shX1 = 3.2; T.el0 = T.el1 = 0.05; T.shZ0 = -0.3 - w * 0.5; T.shZ1 = 0.3 - w * 0.5; T.neckX = 0.75; T.roll = w * 0.32; }
    else if (c === 3) { T.bodyY = -0.5 + 0.012 * br; T.hipX0 = T.hipX1 = 1.35; T.hipZ0 = -0.85; T.hipZ1 = 0.85; T.knee0 = T.knee1 = -2.25; T.shX0 = T.shX1 = 0.45; T.shZ0 = -0.42; T.shZ1 = 0.42; T.el0 = T.el1 = 0.5; T.spineX = 0.02; T.roll = w * 0.25; T.neckX = -0.05; }
    else { T.hipX1 = 1.3; T.hipZ1 = 0.6; T.knee1 = -2.2; T.knee0 = -0.06; T.shX0 = T.shX1 = 2.8; T.shZ0 = -0.62 - w * 0.4; T.shZ1 = 0.62 - w * 0.4; T.el0 = T.el1 = 0.1; T.spineZ = w * 0.25 + s; T.roll = w * 0.16; T.neckX = 0.05; } }
  if (m === 'emote') emote(T, (A as any).emo, A.t, tm, ease);
  // ---- talking (cutscene close-ups): nods, a hand that gestures, a moving mouth ----
  if (A.talk && (m === 'idle' || m === 'guard')) {
    const w = Math.sin(tm * 2.3 + A.seed), q = Math.sin(tm * 3.7);
    T.neckX += 0.035 * Math.sin(tm * 2.6) + 0.03; T.neckY += 0.08 * w; T.spineY += 0.04 * w;   // calm: a nod now and then, a hand that comes up with the important words
    const g = ease(clamp01(0.5 + 1.1 * Math.sin(tm * 0.9 + A.seed))); T.shX1 += (0.55 + 0.12 * q - T.shX1) * g; T.el1 += (1.35 + 0.12 * Math.sin(tm * 2.9) - T.el1) * g; T.shZ1 += (0.22 - T.shZ1) * g;
  }
  // ---- climbing a ladder ----
  if (A.climb) {
    const q = A.climbZ !== undefined ? A.climbZ * 4.4 : tm * 7, c = Math.sin(q), c2 = Math.cos(q);   // hands and feet go with the height: when he stops, they stop
    T.shX0 = 2.5 + 0.35 * c; T.shX1 = 2.5 - 0.35 * c; T.el0 = 0.6 - 0.3 * c; T.el1 = 0.6 + 0.3 * c; T.shZ0 = -0.1; T.shZ1 = 0.1;
    T.hipX0 = 0.9 + 0.45 * c; T.hipX1 = 0.9 - 0.45 * c; T.knee0 = -1.3 - 0.4 * c; T.knee1 = -1.3 + 0.4 * c; T.spineX = 0.08; T.neckX = -0.25; T.bodyY = 0.04 * c2;
  }
  // ---- sitting: lean forward and reach back for the seat on the way down, push off the knees on the way up ----
  if (A.sitK && A.sitK > 0) {
    const k = A.sitK, e = ease(k), mid = Math.sin(Math.PI * k), P = A.sitPose || 0, sw = Math.sin(tm * 0.9 + A.seed), S: Record<string, number> = {
      hipX0: 1.5, hipX1: 1.5, hipZ0: -0.1, hipZ1: 0.1, knee0: -1.45, knee1: -1.45, ankle0: 0.03, ankle1: 0.03, bodyY: -0.36, spineX: 0.03, spineY: 0.05 * sw, shX0: 0.42, shX1: 0.42, el0: 0.75, el1: 0.75, shZ0: -0.1, shZ1: 0.1, neckX: 0.03 * sw, neckY: 0.45 * Math.sin(tm * 0.33 + A.seed), pelvisY: 0 };
    if (P === 1) Object.assign(S, { spineX: 0.2, neckX: -0.12, shX0: -0.1, shZ0: -1.15, el0: 0.35, hipX1: 1.62, hipZ1: 0.34, knee1: -1.2, hipX0: 1.35, knee0: -1.2 });        // leaning back, an arm along the backrest
    if (P === 3) Object.assign(S, { spineX: 0.2, neckX: -0.12, shX1: -0.1, shZ1: 1.15, el1: 0.35, hipX0: 1.62, hipZ0: -0.34, knee0: -1.2, hipX1: 1.35, knee1: -1.2 });   // the same, other arm
    if (P === 4) Object.assign(S, { hipX0: 1.32, hipX1: 1.32, knee0: -0.12, knee1: -0.12, spineX: 0.28, neckX: -0.18, shX0: 0.05, shX1: 0.05, shZ0: -0.5, shZ1: 0.5, el0: 0.4, el1: 0.4, bodyY: -0.42 });   // down the slide, legs out in front
    if (P === 2) Object.assign(S, { spineX: -0.5, neckX: 0.3 + 0.05 * sw, shX0: 0.95, shX1: 0.95, el0: 1.0, el1: 1.0, shZ0: 0.05, shZ1: -0.05, hipZ0: -0.24, hipZ1: 0.24, neckY: 0.12 * sw });   // elbows on the knees
    if (FILM.on) S.neckY *= 0.25;
    for (const q in S) T[q] = T[q] + (S[q] - T[q]) * e;
    T.spineX -= 0.62 * mid; T.neckX += 0.35 * mid; T.hipX0 += 0.3 * mid; T.hipX1 += 0.3 * mid;
    if (A.swing !== undefined) {   // on a swing: hands on the chains, legs out on the way forward and under on the way back
      const f = A.swing, lg = clamp01(0.5 + 1.1 * f) * e; T.shX0 = T.shX1 = 1.55 * e; T.shZ0 = -0.34 * e; T.shZ1 = 0.34 * e; T.el0 = T.el1 = 1.55 * e; T.knee0 = T.knee1 = -1.75 + 1.45 * lg; T.hipX0 = T.hipX1 = 1.35 + 0.22 * lg; T.spineX = 0.05 + 0.22 * lg; T.neckX = -0.1 * lg; T.neckY *= 0.3; }
    if (A.sitUp) { T.shX0 += 0.35 * mid; T.shX1 += 0.35 * mid; T.el0 += 0.35 * mid; T.el1 += 0.35 * mid; } else { T.shX0 -= 0.75 * mid; T.shX1 -= 0.75 * mid; T.el0 -= 0.3 * mid; T.el1 -= 0.3 * mid; T.neckY += 0.5 * mid; }
  }
  // ---- carrying a chair over his head (carry 1..2: 2 = brought down in a swing) ----
  if (A.carry && A.carry > 0 && (m === 'idle' || m === 'walk' || m === 'run' || m === 'guard')) { const sw = A.carry - 1; T.shX0 = T.shX1 = 2.8 - 1.5 * sw; T.el0 = T.el1 = 0.45 + 0.2 * sw; T.shZ0 = -0.28; T.shZ1 = 0.28; T.spineX += 0.25 * sw; }
  // ---- smoking ----
  if (A.smoke && A.smoke > 0 && (m === 'idle' || m === 'walk')) {
    const s = A.smoke;
    if (A.smokeBong) { T.spineX += 0.5 * s; T.neckX += -0.15 * s; T.shX0 = T.shX1 = 0.9 * s; T.el0 = T.el1 = 0.9 * s; T.shZ0 = -0.25 * s; T.shZ1 = 0.25 * s; T.knee0 = T.knee1 = -0.35 * s; T.hipX0 = T.hipX1 = 0.3 * s; T.bodyY -= 0.08 * s; }
    else { T.shX1 = 1.05 * s + T.shX1 * (1 - s); T.el1 = 2.35 * s; T.shZ1 = 0.42 * s; T.neckX += -0.12 * s; }
  }
  // ---- jump overlay ----
  if (A.jump >= 0 && m !== 'skate') {
    const j = A.jump, crouch = j < 0.14 ? Math.sin(j / 0.14 * Math.PI) : j > 0.86 ? Math.sin((j - 0.86) / 0.14 * Math.PI) : 0, air = j >= 0.1 && j <= 0.9 ? Math.sin((j - 0.1) / 0.8 * Math.PI) : 0;
    if (m !== 'jkick' && m !== 'thrown') { T.knee0 = Math.min(T.knee0, -0.9 * crouch - 1.1 * air); T.knee1 = Math.min(T.knee1, -0.9 * crouch - 0.5 * air);
    T.hipX0 = Math.max(T.hipX0, 0.6 * crouch + 1.0 * air); T.hipX1 = Math.max(T.hipX1, 0.5 * crouch + 0.3 * air);
    T.ankle0 = T.ankle1 = 0.5 * crouch; }
    if (m !== 'attack' && m !== 'swing' && m !== 'jkick' && m !== 'thrown' && m !== 'grab' && m !== 'knee') { T.shX0 = T.shX1 = 0.4 * crouch + 1.6 * air; T.shZ0 = -0.2 - 0.5 * air; T.shZ1 = 0.2 + 0.5 * air; T.el0 = T.el1 = 0.5 + 0.4 * air; }
    if (m !== 'thrown') { T.spineX += -0.25 * crouch + 0.1 * air; T.bodyY += -0.22 * crouch; }
  }
  // ---- a bad landing: down on one knee, hands on the ground ----
  if (A.crumple && A.crumple > 0) { const c = Math.min(1, A.crumple * 2.2); for (const [q, v] of [['bodyY', -0.42], ['spineX', -0.75], ['neckX', 0.3], ['hipX0', 1.7], ['knee0', -2.0], ['hipX1', 0.3], ['knee1', -1.75], ['shX0', 1.1], ['shX1', 1.1], ['el0', 0.15], ['el1', 0.15], ['shZ0', -0.2], ['shZ1', 0.2]] as [string, number][]) T[q] += (v - T[q]) * c; }
  if (A.fall) { const w = Math.sin(tm * 17); Object.assign(T, { shX0: 2.2 + 0.5 * w, shX1: 2.2 - 0.5 * w, shZ0: -0.8, shZ1: 0.8, el0: 0.4, el1: 0.4, hipX0: 0.6 + 0.35 * w, hipX1: 0.3 - 0.35 * w, knee0: -0.9, knee1: -0.7, spineX: -0.15, neckX: -0.25 }); }
  // ---- flying ----
  // hovering: upright and a little forward, arms out like a tightrope walker, one knee up, legs treading air.
  // on the move the whole body tips forward until he lies on the wind, chest first, legs trailing; flat out one fist
  // goes in front. He banks into turns, and swings his legs down in front of him to land.
  if (A.fly && A.fly > 0 && (m === 'idle' || m === 'walk' || m === 'run')) {
    const f = A.fly, D = A.flyDown || 0, dtS = Math.min(1, dt * 3.4); A.fv = (A.fv || 0) + ((A.flyMove && D < 0.5 ? (A.flyFast ? 1 : 0.72) : 0) - (A.fv || 0)) * dtS;
    const v = A.fv, sup = clamp01((v - 0.74) / 0.22), s1 = Math.sin(tm * 2.1), s2 = Math.sin(tm * 1.3 + 1), fl = Math.sin(tm * 9), L = (a: number, b: number) => a + (b - a) * clamp01(v * 1.25);
    const F: Record<string, number> = {
      shZ0: L(-1.2 - 0.16 * s1, -0.95 - 0.06 * s1) * (1 - sup * 0.75), shZ1: L(1.2 + 0.16 * s1, 0.95 + 0.06 * s1) * (1 - sup * 0.95), shX0: L(0.1, -0.35) - sup * 0.15, shX1: L(0.1, -0.35) * (1 - sup) + sup * 2.95, el0: 0.3 + 0.12 * s2, el1: (0.3 - 0.12 * s2) * (1 - sup) + 0.05 * sup,
      hipX0: L(0.55 + 0.14 * s2, -0.12 + 0.05 * fl * v), hipX1: L(-0.02 - 0.12 * s2, -0.06 - 0.05 * fl * v), knee0: L(-1.0 - 0.2 * s1, -0.22 - 0.08 * fl), knee1: L(-0.35 + 0.15 * s1, -0.12 + 0.08 * fl), ankle0: L(0.35, -0.55), ankle1: L(0.35, -0.55),
      spineX: L(-0.06, 0.1), spineY: 0.05 * s1 * (1 - v), neckX: L(0.1, 0.78), neckY: L(0.2 * s2, 0), bodyY: 0.03 * s2, pelvisY: 0, pitch: -(0.14 + 1.12 * v), roll: clamp01(v) * (A.bank || 0) };
    if (D > 0) for (const [q, w] of [['hipX0', 0.75], ['hipX1', 0.5], ['knee0', -0.7], ['knee1', -0.5], ['pitch', 0.16], ['shZ0', -1.3], ['shZ1', 1.3], ['shX0', 0.3], ['shX1', 0.3], ['neckX', -0.2], ['ankle0', 0.2], ['ankle1', 0.2]] as [string, number][]) F[q] += (w - F[q]) * D;
    for (const j in F) T[j] = T[j] + (F[j] - T[j]) * f;
  } else A.fv = 0;
  // ---- smooth toward target ----
  let C = cur.get(k); if (!C) { C = { ...T }; cur.set(k, C); }
  const fast = m === 'emote' || m === 'jkick' || m === 'grab' || m === 'knee' || m === 'held' || m === 'thrown' || m === 'floor' || m === 'dodge' || m === 'walk' || m === 'run' || m === 'attack' || m === 'swing' || m === 'throw' || m === 'special' || m === 'hurt' || A.jump >= 0;
  const a = 1 - Math.exp(-dt * (fast ? 26 : 10));
  const slow = 1 - Math.exp(-dt * 6), loose = (m === 'walk' || m === 'run' || m === 'idle') && A.jump < 0 && !A.climb && !(A.fly > 0); for (const j of J) C[j] += (T[j] - C[j]) * (j === 'lie' ? 1 : j === 'pitch' || j === 'roll' ? slow : loose && LAG[j] ? 1 - Math.exp(-dt * LAG[j]) : A.fly > 0 ? Math.min(a, 1 - Math.exp(-dt * 8)) : a);
  // ---- apply ----
  k.body.position.y = C.bodyY; k.body.rotation.x = C.bodyX;
  k.pelvis.rotation.y = C.pelvisY;
  k.spine.rotation.set(C.spineX, C.spineY, C.spineZ);
  for (const i of [0, 1]) {
    const s = i ? 1 : -1;
    k.hips[i].rotation.set(C['hipX' + i], 0, C['hipZ' + i]);
    k.knees[i].rotation.x = C['knee' + i]; k.ankles[i].rotation.x = C['ankle' + i];
    k.shoulders[i].rotation.set(C['shX' + i], 0, C['shZ' + i] || s * 0.07);
    k.elbows[i].rotation.x = C['el' + i];
  }
  k.neck.rotation.set(C.neckX, C.neckY, 0);
  k.body.rotation.x = C.lie ? C.lie : C.bodyX; if (C.lie) k.body.position.y = C.bodyY + 0.12 * Math.sin(C.lie);
  { const y = k.root.rotation.y; let d = y - (k.ly ?? y); d = Math.atan2(Math.sin(d), Math.cos(d)); k.ly = y; const w = (m === 'walk' || m === 'run') && A.jump < 0 && dt > 0 ? Math.max(-1, Math.min(1, d / dt * 0.11)) * (m === 'run' ? 0.13 : 0.05) : 0; k.lean = (k.lean || 0) + (w - (k.lean || 0)) * Math.min(1, dt * 7); }
  k.body.position.z = 0; k.body.position.x = 0; k.body.rotation.z = C.roll + (k.lean || 0);
  if (Math.abs(C.pitch) > 0.001 && !C.lie) { const h = 0.5 * (k.H || 1), th = C.pitch; k.body.rotation.x = th; k.body.position.y = C.bodyY + h - h * Math.cos(th); k.body.position.z = -h * Math.sin(th); }   // tip about the hips, not the feet
  if (A.swing !== undefined && A.sitK > 0.5) { const th = A.swing, h = 0.46; k.body.rotation.x = th; k.body.position.y = C.bodyY + h - h * Math.cos(th); k.body.position.z = -h * Math.sin(th); }   // he hangs in line with the chains
  if (m === 'dodge') {   // the ball turns about its own middle, low over the ground
    const u = clamp01(A.t / Math.max(0.05, A.dur)), e = clamp01((u - 0.06) / 0.8), r = e * e * (3 - 2 * e) * 0.55 + e * 0.45, th = -Math.PI * 2 * r, H = k.H || 1, h = 0.5 * H, ball = Math.sin(Math.PI * clamp01((u - 0.04) / 0.88)), low = -0.17 * H * ball;
    k.body.rotation.x = th; k.body.position.y = C.bodyY * (1 - ball) + h - h * Math.cos(th) + low; k.body.position.z = -h * Math.sin(th);
  }
  // blink
  const bt = (tm + A.seed * 7) % 4.2, bl = bt < 0.17 ? Math.sin(Math.PI * bt / 0.17) ** 0.6 : 0;
  for (const l of k.lids) l.rotation.x = -bl * (k.blinkA || 1);
if (k.talk) { const o = k.mo = lips(k, A, dt), up = k.mup = o > (k.mup ? 0.1 : 0.17); k.talk.open.visible = up; k.talk.line.visible = !up; if (up) k.talk.open.scale.set(0.86 - 0.1 * o, 0.2 + 0.52 * o, 0.9); }
}

function animateDog(k: any, A: AnimState, dt: number) {
  const tm = A.time, moving = A.mode === 'walk' || A.mode === 'run';
  const p = A.phase * 1.4;
  k.g = (k.g || 0) + ((moving ? 1 : 0) - (k.g || 0)) * Math.min(1, dt * 9); const g = k.g;   // sets off and stops softly
  k.legs.forEach((l: any, i: number) => { l.rotation.x = g * 0.6 * Math.sin(p + (i === 0 || i === 3 ? 0 : Math.PI)); });
  k.body.position.y = g * 0.02 * Math.abs(Math.sin(p)) + (1 - g) * 0.004 * Math.sin(tm * 3.2); if (k.spine) { k.spine.rotation.y = g * 0.05 * Math.sin(p); k.spine.rotation.x = g * 0.03 * Math.cos(2 * p); }
  k.tail.rotation.z = Math.sin(tm * 9 + g * Math.sin(tm * 9)) * (0.6 - 0.15 * g);
  k.neck.rotation.y = (1 - g) * 0.35 * Math.sin(tm * 0.8 + A.seed); k.neck.rotation.z = (1 - g) * 0.16 * Math.max(0, Math.sin(tm * 0.47 + A.seed * 2)) ** 3;
  k.neck.rotation.x = g * (0.1 + 0.05 * Math.cos(2 * p)) + (1 - g) * 0.05 * Math.sin(tm * 2);
  if (A.jump >= 0) k.body.position.y += 0;
  void dt;
}
