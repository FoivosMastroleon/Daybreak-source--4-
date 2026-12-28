// @ts-nocheck
// Emotes on the rig: which ones reuse the yoga poses, and the one finger the mitten hands don't normally have.
import * as THREE from 'three';
export const YOGA_E: Record<string, number> = { tree: 1, warrior: 2, lotus: 3 };
/** show or hide the finger on the right hand (made the first time it's needed) */
export function finger(k: any, on: boolean) {
  if (!on && !k.fingerM) return; const w = k.wrists?.[1]; if (!w) return;
  if (!k.fingerM) {
    const m = w.children[0]?.material, g = k.fingerM = new THREE.Group(); g.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.019, 0.1, 5, 12), m)); g.children[0].position.set(0, -0.14, -0.004);
    for (const z of [-0.031, 0.026]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), m); b.position.set(-0.012, -0.082, z); g.add(b); }   // the folded fingers beside it
    w.add(g);
  }
  k.fingerM.visible = on; const mitt = w.children[0]; mitt.scale.y = on ? 0.74 : 1; w.scale.setScalar(on ? 1.35 : 1);
}
/** joint targets for one emote at time t */
export function emote(T: any, id: string, t: number, tm: number, ease: any) {
  const S = Math.sin, inn = ease(Math.min(1, t / 0.28)), set = (o: any, k = inn) => { for (const j in o) T[j] = T[j] + (o[j] - T[j]) * k; };
  switch (id) {
    case 'wave': set({ shX1: 2.5, shZ1: 0.55 + 0.1 * S(t * 9), el1: 0.55 + 0.35 * S(t * 9), spineZ: 0.05, neckY: 0.05, neckX: -0.05, spineY: 0.1 }); break;
    case 'finger': { const p = 1 + 0.06 * S(t * 7) * (t > 0.5 ? 1 : 0); set({ shX1: 2.05 * p, shZ1: 0.3, el1: 0.95, spineY: 0.3, spineX: -0.1, neckX: -0.12, neckY: -0.22, shZ0: -0.55, el0: 1.5, shX0: -0.25, hipX0: 0.12, knee0: -0.08 }); break; }
    case 'laugh': { const h = S(t * 17); set({ spineX: 0.16 + 0.1 * S(t * 2.4) + 0.03 * h, neckX: -0.32 + 0.06 * h, shX0: 0.7, el0: 1.75, shZ0: 0.42, shX1: 0.7 + 0.03 * h, el1: 1.75, shZ1: -0.42, knee0: -0.25, knee1: -0.25, hipX0: 0.18, hipX1: 0.18, ankle0: 0.1, ankle1: 0.1, bodyY: -0.03 + 0.014 * h }); break; }
    case 'clap': { const c = 0.5 + 0.5 * S(t * 15); set({ shX0: 1.75, shX1: 1.75, el0: 1.1, el1: 1.1, shZ0: 0.42 - 0.95 * c, shZ1: -0.42 + 0.95 * c, neckX: 0.05 * S(t * 7.5), spineX: -0.04 }); break; }
    case 'pointfar': set({ shX1: 1.55, shZ1: 0.02, el1: 0.05 + 0.05 * S(t * 6), spineY: 0.38, neckY: -0.32, shX0: 0.1, shZ0: -0.4, el0: 1.3, hipX0: 0.12 }); break;
    case 'shrug': { const u = 0.5 + 0.5 * S(Math.min(t * 5, 1.57)) - 0.12 * S(Math.max(0, t - 0.5) * 6); set({ shX0: 0.45, shX1: 0.45, shZ0: -0.75 * u - 0.1, shZ1: 0.75 * u + 0.1, el0: 1.75, el1: 1.75, neckY: 0.22 * S(t * 4), neckX: 0.1, spineX: 0.04, bodyY: 0.012 * u }); break; }
    case 'facepalm': set({ shX1: 2.22, shZ1: -0.4, el1: 1.12, neckX: 0.42, neckY: 0.16 + 0.12 * S(t * 3.2), spineX: -0.16, shZ0: -0.1, el0: 0.3 }); break;
    case 'salute': set({ shX1: 1.45, shZ1: 0.95, el1: 2.2, spineX: 0.03, neckX: -0.04, neckY: 0, shX0: 0, shZ0: -0.03, el0: 0.05, knee0: 0, knee1: 0, hipX0: 0, hipX1: 0 }); break;
    case 'twostep': { const b = t * 7.4, s = S(b / 2), q = Math.abs(S(b)); set({ bodyX: 0.13 * s, bodyY: -0.09 + 0.07 * q, hipZ0: -0.16 - 0.1 * s, hipZ1: 0.16 - 0.1 * s, knee0: -0.35 - 0.3 * Math.max(0, s), knee1: -0.35 - 0.3 * Math.max(0, -s), hipX0: 0.22 + 0.2 * Math.max(0, s), hipX1: 0.22 + 0.2 * Math.max(0, -s), ankle0: 0.12, ankle1: 0.12, spineZ: -0.14 * s, spineY: 0.25 * s, neckZ: 0, neckX: 0.12 * S(b), shX0: 0.75 + 0.45 * S(b), shX1: 0.75 - 0.45 * S(b), el0: 1.5, el1: 1.5, shZ0: -0.35, shZ1: 0.35, pelvisY: 0.2 * s }); break; }
    case 'robot': { const n = Math.floor(t * 2.6), f = ease(Math.min(1, (t * 2.6 - n) * 3.2)), P = [[1.5, 0.1, 1.5, 0.1, 0.5], [1.5, 1.57, 0.1, 1.57, -0.5], [0.1, 1.57, 1.5, 1.57, 0.5], [1.5, 1.57, 1.5, 1.57, 0], [0.6, 1.57, 2.6, 1.0, -0.6], [2.6, 1.0, 0.6, 1.57, 0.6]], a = P[n % 6], b = P[(n + 1) % 6], L = (i: number) => a[i] + (b[i] - a[i]) * f; set({ shX0: L(0), el0: L(1), shX1: L(2), el1: L(3), spineY: L(4) * 0.8, neckY: -L(4), shZ0: -0.2, shZ1: 0.2, knee0: -0.1, knee1: -0.1, spineX: 0, neckX: 0.06 * (n % 2 ? 1 : -1) }); break; }
    case 'flex': { const p = 0.5 + 0.5 * S(t * 3.4); set({ shX0: 0.15, shX1: 0.15, shZ0: -1.5, shZ1: 1.5, el0: 2.0 + 0.3 * p, el1: 2.0 + 0.3 * p, spineX: 0.09, neckY: 0.5 * S(t * 1.7), neckX: 0.05, hipZ0: -0.16, hipZ1: 0.16, bodyY: -0.02 }); break; }
    case 'pushup': { const d = t < 0.7 ? 0 : 0.5 - 0.5 * Math.cos((t - 0.7) * 4.2); set({ pitch: -1.2 - 0.2 * d, bodyY: -0.2 - 0.15 * d, shX0: 1.5 - 0.55 * d, shX1: 1.5 - 0.55 * d, el0: 0.05 + 1.25 * d, el1: 0.05 + 1.25 * d, shZ0: -0.12 - 0.35 * d, shZ1: 0.12 + 0.35 * d, neckX: -0.4, spineX: 0, hipX0: 0, hipX1: 0, knee0: 0, knee1: 0, ankle0: -0.5, ankle1: -0.5 }, ease(Math.min(1, t / 0.6))); break; }
    case 'sit': set({ bodyY: -0.52, spineX: -0.12, hipX0: 1.7, hipX1: 1.25, hipZ0: -0.2, hipZ1: 0.5, knee0: -1.75, knee1: -2.1, ankle0: 0.1, shX0: 0.95, el0: 0.6, shZ0: 0, shX1: -0.55, shZ1: 0.35, el1: 0.1, neckX: 0.04 * S(tm), neckY: 0.35 * S(tm * 0.5) }, ease(Math.min(1, t / 0.55))); break;
    case 'cheer': { const h = Math.abs(S(t * 6)); set({ shX0: 2.95, shX1: 2.95, shZ0: -0.35, shZ1: 0.35, el0: 0.2 + 0.4 * h, el1: 0.2 + 0.4 * h, bodyY: 0.12 * h, knee0: -0.3 * (1 - h), knee1: -0.3 * (1 - h), hipX0: 0.15 * (1 - h), hipX1: 0.15 * (1 - h), neckX: -0.2 }); break; }
    case 'bow': { const u = S(Math.min(1, t / 1.9) * Math.PI); set({ spineX: -0.95 * u, neckX: 0.25 * u, shX1: 0.7 * u, el1: 1.7 * u, shZ1: -0.3 * u, shX0: -0.4 * u, shZ0: -0.7 * u, hipX0: -0.08, bodyY: -0.02 * u }, 1); break; }
    // ---- while talking (stage.ts) ----
    case 'give': { const u = ease(Math.min(1, t / 0.45)) * (1 - ease(Math.max(0, Math.min(1, (t - 1.7) / 0.5)))); set({ shX1: 1.15 * u + 0.1, el1: 0.55 + 0.25 * (1 - u), shZ1: 0.06, spineX: -0.12 * u, spineY: 0.22 * u, neckX: 0.06 }, 1); break; }
    case 'offer': set({ shX1: 0.95 + 0.03 * S(t * 2), el1: 0.85, shZ1: 0.05, spineX: -0.08, spineY: 0.16, neckX: 0.05 }); break;
    case 'hold': set({ shX1: 0.45, el1: 1.55 + 0.03 * S(t * 2), shZ1: 0.02, neckX: 0.24, neckY: -0.12, spineY: 0.05 }); break;
    case 'carry': set({ shX0: 0.62, shX1: 0.62, el0: 1.15, el1: 1.15, shZ0: 0.1, shZ1: -0.1, spineX: 0.05, neckX: 0.16 }); break;
    case 'read': set({ shX1: 0.55, el1: 1.75, shZ1: -0.06, neckX: 0.36 + 0.03 * S(t * 1.7), neckY: -0.1, spineX: -0.05, shX0: 0.35, el0: 1.7, shZ0: 0.12 }); break;
    case 'phone': set({ shX1: 0.75, el1: 2.45, shZ1: 0.55, neckZ: 0, neckY: -0.12 + 0.08 * S(t * 2.1), neckX: 0.02, spineY: 0.05 }); break;
    case 'drink': { const u = S(Math.min(1, t / 1.7) * Math.PI); set({ shX1: 0.55 + 0.75 * u, el1: 1.5 + 0.75 * u, shZ1: 0.12 - 0.3 * u, neckX: 0.05 - 0.42 * u, spineX: 0.1 * u }, 1); break; }
    case 'eat': { const u = 0.5 + 0.5 * S(t * 5.2); set({ shX1: 0.95 + 0.25 * u, el1: 2.0 + 0.2 * u, shZ1: -0.18, neckX: 0.16 - 0.1 * u, spineX: -0.05 }); break; }
    case 'puff': { const u = S(Math.min(1, t / 1.5) * Math.PI); set({ shX1: 0.55 + 0.55 * u, el1: 1.5 + 0.85 * u, shZ1: 0.3, neckX: -0.14 * u, spineX: 0.05 }, 1); break; }
    case 'write': set({ shX0: 0.6, el0: 1.6, shZ0: 0.15, shX1: 0.72 + 0.03 * S(t * 17), el1: 1.6 + 0.05 * S(t * 13), shZ1: -0.16 + 0.06 * S(t * 9), neckX: 0.34 }); break;
    case 'count': { const k = Math.floor(t * 1.8) % 4, b = Math.max(0, 1 - ((t * 1.8) % 1) * 4); set({ shX0: 0.75, el0: 1.75, shZ0: 0.05, shX1: 0.85 + 0.18 * b, el1: 1.75 - 0.2 * b, shZ1: -0.3 - 0.05 * k, neckX: 0.18, spineX: -0.03 }); break; }
    case 'cash': set({ shX1: 0.95, el1: 1.55 + 0.1 * S(t * 15), shZ1: 0.2 + 0.05 * S(t * 15 + 1), neckY: 0.12, neckX: -0.04, spineY: 0.12, shX0: 0.05, el0: 0.4 }); break;
    case 'whisper': set({ spineX: -0.34, neckX: 0.14, neckY: 0.18 * S(t * 2.2), shX1: 1.05, el1: 2.1, shZ1: -0.22, shX0: 0.15, el0: 0.5, bodyY: -0.02 }); break;
    case 'no': set({ neckY: 0.42 * S(t * 9) * Math.max(0, 1 - t / 1.5), neckX: 0.04, shX1: 0.6, el1: 1.5, shZ1: 0.42 + 0.2 * S(t * 9), spineX: 0.05 }); break;
    case 'nod': set({ neckX: 0.06 + 0.26 * Math.max(0, S(t * 8)) * Math.max(0, 1 - t / 1.4), spineX: -0.03, shX1: 0.2, el1: 0.5 }); break;
    case 'point': set({ shX1: 1.45, shZ1: -0.02, el1: 0.12 + 0.12 * S(t * 7), spineX: -0.12, spineY: 0.3, neckY: -0.24, shX0: -0.15, el0: 0.7, hipX0: 0.12 }); break;
    case 'there': set({ shX1: 1.35, shZ1: 1.15, el1: 0.08, spineY: -0.25, neckY: -0.55 + 0.4 * Math.min(1, Math.max(0, t - 1.1) * 3), neckX: -0.05, shX0: 0.05 }); break;
    case 'open': { const u = 0.92 + 0.08 * S(t * 3); set({ shX0: 0.55 * u, shX1: 0.55 * u, shZ0: -0.5, shZ1: 0.5, el0: 1.1, el1: 1.1, neckX: -0.05, neckY: 0.1 * S(t * 2), spineX: 0.05 }); break; }
    case 'big': { const h = Math.abs(S(t * 6.5)); set({ shX0: 1.35 + 0.25 * h, shX1: 1.35 + 0.25 * h, shZ0: -0.75, shZ1: 0.75, el0: 0.9 - 0.3 * h, el1: 0.9 - 0.3 * h, neckX: -0.12, spineX: -0.05 + 0.08 * h, bodyY: 0.02 * h }); break; }
    case 'explain': { const a = 0.5 + 0.5 * S(t * 3.1), b = 0.5 + 0.5 * S(t * 3.1 + 1.9); set({ shX0: 0.35 + 0.3 * a, el0: 1.3 + 0.2 * b, shZ0: -0.22, shX1: 0.45 + 0.35 * b, el1: 1.35 + 0.2 * a, shZ1: 0.2 + 0.12 * a, neckY: 0.1 * S(t * 1.7), neckX: 0.05 * S(t * 3.1), spineY: 0.08 * S(t * 1.55) }); break; }
    case 'hips': set({ shX0: -0.18, shX1: -0.18, shZ0: -0.78, shZ1: 0.78, el0: 1.75, el1: 1.75, spineX: 0.06, neckY: 0.12 * S(t * 1.6), hipZ0: -0.06, hipZ1: 0.06 }); break;
    case 'arms': set({ shX0: 0.62, shX1: 0.68, el0: 2.0, el1: 1.95, shZ0: 0.42, shZ1: -0.42, spineX: 0.07, neckY: 0.1 * S(t * 1.4), neckX: 0.02 }); break;
    case 'think': set({ shX1: 0.95, el1: 2.25, shZ1: -0.2, shX0: 0.55, el0: 1.75, shZ0: 0.4, neckX: 0.02, neckY: 0.25 + 0.06 * S(t * 1.8), spineX: -0.02 }); break;
    case 'sad': set({ neckX: 0.5, spineX: -0.2, shX0: 0.05, shX1: 0.05, el0: 0.1, el1: 0.1, bodyY: -0.02 }); break;
    case 'lookup': set({ neckX: -0.45, spineX: 0.08, shX1: 1.6, el1: 1.7, shZ1: 0.5 }); break; case 'lookdown': set({ neckX: 0.48, spineX: -0.12, shX0: 0.15, shX1: 0.15 }); break;
    case 'listen': set({ shX1: 1.0, el1: 2.4, shZ1: 0.6, neckY: 0.25, neckX: 0.12, spineX: -0.04 }); break;
    case 'cough': { const h = Math.max(0, S(t * 13)); set({ spineX: -0.3 - 0.16 * h, neckX: 0.25 + 0.15 * h, shX1: 0.95, el1: 2.2, shZ1: -0.3, shX0: 0.6, el0: 1.4, shZ0: 0.3, knee0: -0.2, knee1: -0.2, hipX0: 0.12, hipX1: 0.12, bodyY: -0.03 }); break; }
    case 'blow': { const u = ease(Math.min(1, t / 0.5)), o = Math.max(0, S(Math.min(1, Math.max(0, t - 0.5) / 0.8) * Math.PI)); set({ shX1: 1.05, el1: 1.5 - 0.3 * u, shZ1: -0.1, spineX: 0.12 * u - 0.35 * o, neckX: -0.1 * u + 0.05, neckY: 0 }, 1); break; }
    case 'stir': { const a = t * 4.2; set({ spineX: -0.42, neckX: 0.3, shX1: 1.05 + 0.12 * S(a), shZ1: 0.05 + 0.2 * Math.cos(a), el1: 0.6, shX0: 0.4, el0: 1.0, shZ0: -0.2, knee0: -0.3, knee1: -0.3, hipX0: 0.35, hipX1: 0.35, bodyY: -0.06 }); break; }
    case 'kneel': set({ bodyY: -0.42, hipX0: 1.55, knee0: -1.65, ankle0: 0.1, hipX1: 0.1, knee1: -1.75, ankle1: -0.4, spineX: -0.32, neckX: 0.3, shX0: 0.95, el0: 0.75, shX1: 0.95 + 0.1 * S(t * 2.4), el1: 0.7, shZ0: 0.05, shZ1: -0.05 }, ease(Math.min(1, t / 0.55))); break;
    case 'hug': set({ spineX: -0.95 + 0.03 * S(t * 3), neckX: 0.25, neckY: 0.35, shX0: 1.75, shX1: 1.75, shZ0: -0.62, shZ1: 0.62, el0: 0.25, el1: 0.25, hipX0: 0.35, hipX1: 0.2, knee0: -0.2, knee1: -0.15 }); break;
    case 'fix': { const a = S(t * 8); set({ bodyY: -0.42, hipX0: 1.55, knee0: -1.65, ankle0: 0.1, hipX1: 0.1, knee1: -1.75, ankle1: -0.4, spineX: -0.35, neckX: 0.25, shX0: 1.1, el0: 0.6, shX1: 1.15 + 0.12 * a, el1: 0.65 + 0.25 * a, shZ0: 0.05, shZ1: 0.05 * a }, ease(Math.min(1, t / 0.55))); break; }
  }
}
