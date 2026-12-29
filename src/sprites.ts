// Character sprites: painted with smooth shapes and gradients at full detail, then given a soft dark outline.
// Overworld/fight sprites are 20x24 logical px; feet sit at y≈21.5, centred at x=10.
import { mkCanvas, shade, rgba, ell, rr, hgrad, vgrad, rgrad, blit, G, PX } from './gfx';
import { D } from './core';
import type { Dir } from './core';

export interface Look {
  kind?: 'human' | 'dog'; beast?: string; scale?: number; dwarf?: boolean; troll?: boolean; gnome?: string; female?: boolean; tophat?: boolean;
  skin: string; hair: string;
  style: 'short' | 'long' | 'bald' | 'cap' | 'buzz' | 'curly';
  shirt: string; pants: string; shoes: string;
  jacket?: string; cap?: string; glasses?: boolean; chain?: boolean;
  beard?: boolean; mustache?: boolean; fat?: boolean; apron?: string; hood?: string; beanie?: boolean; shades?: string; chi?: boolean; /** anything the 3D figure has that the words above can't say (r3d/chars.ts) */ x3?: any;
}

export const SW = 20, SH = 24;
const OUT = '#1c1822';

/** cylinder-style shading, light from the upper right */
const lit = (g: G, x0: number, x1: number, c: string) => hgrad(g, x0, x1, [shade(c, 0.66), shade(c, 0.92), c, shade(c, 1.14)]);

function limb(g: G, x: number, y: number, w: number, h: number, c: string) { rr(g, x, y, w, h, w / 2, lit(g, x, x + w, c)); }
function shoe(g: G, cx: number, y: number, c: string, side = false) {
  ell(g, cx + (side ? 0.6 : 0), y, side ? 2.2 : 1.6, 1.15, vgrad(g, y - 1.2, y + 1.2, [shade(c, 1.4), c, shade(c, 0.6)]));
}

function headShape(g: G, cx: number, cy: number, L: Look, side: boolean) {
  const sk = L.skin;
  if (side) {
    ell(g, cx - 0.3, cy, 4.3, 4.4, rgrad(g, cx, cy, 0, 4.6, [shade(sk, 1.08), sk, shade(sk, 0.78)], cx + 1.4, cy - 1.6));
    ell(g, cx + 3.8, cy + 0.8, 0.9, 0.75, shade(sk, 0.92)); // nose
    ell(g, cx - 1.4, cy + 0.6, 0.9, 1.2, shade(sk, 0.82)); // ear
  } else {
    ell(g, cx - 4.3, cy + 0.6, 0.8, 1.2, shade(sk, 0.8)); ell(g, cx + 4.3, cy + 0.6, 0.8, 1.2, shade(sk, 0.9));
    ell(g, cx, cy, 4.5, 4.4, rgrad(g, cx, cy, 0, 4.7, [shade(sk, 1.08), sk, shade(sk, 0.76)], cx + 1.5, cy - 1.6));
  }
}
function face(g: G, cx: number, cy: number, L: Look, side: boolean) {
  const brow = shade(L.hair, 0.8);
  if (side) {
    ell(g, cx + 2.2, cy + 0.2, 0.55, 0.85, '#1a1620'); ell(g, cx + 2.35, cy - 0.1, 0.2, 0.25, '#ffffff');
    rr(g, cx + 1.4, cy - 1.4, 1.8, 0.45, 0.2, brow);
    rr(g, cx + 2.2, cy + 2.4, 1.3, 0.35, 0.2, shade(L.skin, 0.55));
    if (L.glasses) { rr(g, cx + 1.1, cy - 0.7, 2.6, 1.7, 0.5, L.shades || '#121212'); rr(g, cx - 1.2, cy - 0.3, 2.6, 0.35, 0.2, '#121212'); }
    if (L.beard) { g.fillStyle = L.hair; g.beginPath(); g.ellipse(cx + 1, cy + 2.6, 3, 1.9, 0, 0, Math.PI * 2); g.fill(); rr(g, cx + 2.1, cy + 2.3, 1.2, 0.35, 0.2, '#6a2a26'); }
    else if (L.mustache) rr(g, cx + 2, cy + 1.8, 1.8, 0.6, 0.3, L.hair);
    return;
  }
  for (const s of [-1, 1]) {
    ell(g, cx + s * 1.75, cy + 0.6, 0.62, 0.92, '#1a1620');
    ell(g, cx + s * 1.75 + 0.2, cy + 0.25, 0.22, 0.26, '#ffffff');
    rr(g, cx + s * 1.75 - 0.9, cy - 0.9, 1.8, 0.45, 0.2, brow);
  }
  ell(g, cx - 2.7, cy + 1.9, 0.8, 0.45, 'rgba(230,110,100,0.25)'); ell(g, cx + 2.7, cy + 1.9, 0.8, 0.45, 'rgba(230,110,100,0.25)');
  rr(g, cx - 0.7, cy + 2.55, 1.4, 0.38, 0.2, shade(L.skin, 0.5));
  if (L.glasses) {
    const lens = L.shades || '#16161c';
    for (const s of [-1, 1]) { rr(g, cx + s * 1.8 - 1.35, cy - 0.2, 2.7, 1.8, 0.6, lens); ell(g, cx + s * 1.8 - 0.4, cy + 0.2, 0.5, 0.3, 'rgba(255,255,255,0.55)'); }
    rr(g, cx - 0.6, cy + 0.1, 1.2, 0.35, 0.2, '#121212');
  }
  if (L.beard) {
    g.fillStyle = L.hair; g.beginPath();
    g.moveTo(cx - 4.2, cy + 0.6); g.quadraticCurveTo(cx - 4, cy + 4.6, cx, cy + 4.9); g.quadraticCurveTo(cx + 4, cy + 4.6, cx + 4.2, cy + 0.6);
    g.quadraticCurveTo(cx + 2.4, cy + 2, cx, cy + 1.7); g.quadraticCurveTo(cx - 2.4, cy + 2, cx - 4.2, cy + 0.6); g.fill();
    rr(g, cx - 0.8, cy + 2.6, 1.6, 0.4, 0.2, '#6a2a26');
  } else if (L.mustache) rr(g, cx - 1.6, cy + 1.75, 3.2, 0.75, 0.35, L.hair);
}
function hairFront(g: G, cx: number, cy: number, L: Look) {
  const hr = L.hair, hg = rgrad(g, cx, cy - 2, 0, 5.5, [shade(hr, 1.35), hr, shade(hr, 0.7)], cx + 1.6, cy - 3.6);
  const cap = (c: string, beanie?: boolean) => {
    if (beanie) {
      ell(g, cx, cy - 1.6, 4.9, 3.6, rgrad(g, cx, cy - 2, 0, 5, [shade(c, 1.25), c, shade(c, 0.7)], cx + 1.4, cy - 3.5));
      rr(g, cx - 4.9, cy - 1.4, 9.8, 1.8, 0.8, vgrad(g, cy - 1.4, cy + 0.4, [shade(c, 0.95), shade(c, 0.7)]));
      for (let k = -4; k <= 4; k += 1.1) R0(g, cx + k, cy - 1.3, PX * 1.5, 1.6, rgba(shade(c, 0.5), 0.5));
      ell(g, cx, cy - 5.4, 1.1, 1, shade(c, 1.2));
    } else {
      ell(g, cx, cy - 1.8, 4.8, 3.4, rgrad(g, cx, cy - 2, 0, 5, [shade(c, 1.3), c, shade(c, 0.66)], cx + 1.4, cy - 3.5));
      ell(g, cx, cy - 0.2, 5, 1.3, vgrad(g, cy - 1.4, cy + 1.1, [shade(c, 0.9), shade(c, 0.55)]));
      ell(g, cx + 0.8, cy - 3, 1.4, 0.7, 'rgba(255,255,255,0.3)');
    }
  };
  switch (L.style) {
    case 'short':
      g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy - 1.4, 4.85, 3.6, 0, Math.PI, 0);
      g.quadraticCurveTo(cx + 4.4, cy + 0.8, cx + 3.8, cy + 0.6); g.quadraticCurveTo(cx + 1.5, cy - 1.2, cx - 0.6, cy - 0.8);
      g.quadraticCurveTo(cx - 3, cy - 0.6, cx - 4.2, cy + 0.8); g.closePath(); g.fill();
      break;
    case 'curly':
      for (let i = 0; i < 11; i++) { const a = Math.PI + (i / 10) * Math.PI; ell(g, cx + Math.cos(a) * 4.4, cy - 1 + Math.sin(a) * 3.8, 1.7, 1.6, i % 2 ? hr : shade(hr, 0.85)); }
      ell(g, cx, cy - 2.4, 3.8, 2.6, hg);
      for (let i = 0; i < 6; i++) ell(g, cx - 3 + i * 1.2, cy - 3.6 + (i % 2) * 0.6, 0.45, 0.4, rgba(shade(hr, 1.5), 0.6));
      break;
    case 'long':
      g.fillStyle = hg; g.beginPath(); g.ellipse(cx, cy - 1.2, 4.9, 3.7, 0, Math.PI, 0);
      g.lineTo(cx + 4.8, cy + 4); g.lineTo(cx + 3.6, cy + 4.4); g.quadraticCurveTo(cx + 3.6, cy - 0.6, cx + 1, cy - 1.2);
      g.quadraticCurveTo(cx - 3.2, cy - 0.6, cx - 3.6, cy + 4.4); g.lineTo(cx - 4.8, cy + 4); g.closePath(); g.fill();
      break;
    case 'buzz':
      g.fillStyle = rgba(hr, 0.85); g.beginPath(); g.ellipse(cx, cy - 1, 4.6, 3.4, 0, Math.PI, 0); g.quadraticCurveTo(cx, cy - 1.6, cx - 4.6, cy - 1); g.fill();
      break;
    case 'bald':
      ell(g, cx + 1.2, cy - 2.8, 1.4, 0.8, 'rgba(255,255,255,0.35)');
      ell(g, cx - 4.1, cy + 0.2, 0.8, 1.3, hr); ell(g, cx + 4.1, cy + 0.2, 0.8, 1.3, hr);
      break;
    case 'cap':
      ell(g, cx - 4, cy + 0.4, 0.9, 1.4, hr); ell(g, cx + 4, cy + 0.4, 0.9, 1.4, hr);
      cap(L.cap || '#c83a3a', L.beanie);
      break;
  }
}
function hairBack(g: G, cx: number, cy: number, L: Look) {
  const hr = L.hair, hg = rgrad(g, cx, cy - 1, 0, 6, [shade(hr, 1.3), hr, shade(hr, 0.68)], cx + 1.6, cy - 3);
  if (L.style === 'bald') { ell(g, cx + 1, cy - 2.2, 1.6, 1, 'rgba(255,255,255,0.3)'); rr(g, cx - 4.3, cy + 0.8, 8.6, 2.4, 1.2, hr); return; }
  if (L.style === 'cap') {
    const c = L.cap || '#c83a3a';
    rr(g, cx - 4.4, cy - 0.2, 8.8, 4, 2, hr);
    ell(g, cx, cy - 1.3, 4.9, L.beanie ? 3.9 : 3.5, rgrad(g, cx, cy - 2, 0, 5, [shade(c, 1.25), c, shade(c, 0.66)], cx + 1.4, cy - 3.4));
    if (!L.beanie) rr(g, cx - 1.4, cy + 1, 2.8, 0.9, 0.4, shade(c, 0.5)); else ell(g, cx, cy - 5.1, 1.1, 1, shade(c, 1.2));
    return;
  }
  const len = L.style === 'long' ? 5.6 : L.style === 'buzz' ? 1.2 : 2.6;
  rr(g, cx - 4.7, cy - 1.4, 9.4, 4 + len, 3.4, hg);
  ell(g, cx, cy - 1.2, 4.75, 3.6, hg);
  if (L.style === 'curly') for (let i = 0; i < 12; i++) ell(g, cx - 4.4 + (i % 6) * 1.75, cy - 3 + Math.floor(i / 6) * 3, 1.5, 1.5, i % 2 ? hr : shade(hr, 0.85));
  if (L.style === 'buzz') ell(g, cx, cy + 2.4, 3.8, 1.6, shade(L.skin, 0.9));
}
function hairSide(g: G, cx: number, cy: number, L: Look) {
  const hr = L.hair, hg = rgrad(g, cx, cy - 1, 0, 6, [shade(hr, 1.3), hr, shade(hr, 0.68)], cx + 1.2, cy - 3);
  switch (L.style) {
    case 'bald': ell(g, cx - 2.4, cy + 0.2, 1.2, 1.6, hr); ell(g, cx + 0.8, cy - 2.6, 1.2, 0.7, 'rgba(255,255,255,0.35)'); break;
    case 'cap': {
      const c = L.cap || '#c83a3a';
      ell(g, cx - 2.6, cy + 0.6, 1.6, 2, hr);
      ell(g, cx - 0.4, cy - 1.6, 4.5, L.beanie ? 3.8 : 3.3, rgrad(g, cx, cy - 2, 0, 5, [shade(c, 1.25), c, shade(c, 0.66)], cx + 1.4, cy - 3.4));
      if (L.beanie) { rr(g, cx - 4.6, cy - 1.2, 8.6, 1.6, 0.7, shade(c, 0.75)); ell(g, cx - 0.4, cy - 5.3, 1, 0.9, shade(c, 1.2)); }
      else rr(g, cx + 1.8, cy - 0.9, 4.2, 1.1, 0.5, shade(c, 0.6));
      break;
    }
    case 'long':
      rr(g, cx - 4.8, cy - 2, 5.4, 9.2, 2.4, hg); ell(g, cx - 0.4, cy - 1.6, 4.6, 3.4, hg);
      break;
    case 'curly':
      for (let i = 0; i < 8; i++) { const a = Math.PI * 0.75 + (i / 7) * Math.PI * 1.1; ell(g, cx - 0.4 + Math.cos(a) * 4, cy - 0.8 + Math.sin(a) * 3.6, 1.6, 1.5, i % 2 ? hr : shade(hr, 0.85)); }
      ell(g, cx - 0.6, cy - 2.2, 3.6, 2.4, hg);
      break;
    case 'buzz':
      g.fillStyle = rgba(hr, 0.85); g.beginPath(); g.ellipse(cx - 0.4, cy - 1, 4.4, 3.4, 0, Math.PI * 0.95, Math.PI * 2.05); g.fill();
      break;
    default:
      g.fillStyle = hg; g.beginPath(); g.ellipse(cx - 0.4, cy - 1.4, 4.6, 3.5, 0, Math.PI * 0.85, Math.PI * 2.05);
      g.quadraticCurveTo(cx + 1, cy - 1.2, cx - 1.2, cy + 0.2); g.lineTo(cx - 2.6, cy + 2.4); g.lineTo(cx - 4.4, cy + 1.6); g.closePath(); g.fill();
  }
}
function R0(g: G, x: number, y: number, w: number, h: number, c: string) { g.fillStyle = c; g.fillRect(x, y, w, h); }

function human(g: G, L: Look, view: 'down' | 'up' | 'side', frame: number) {
  const cx = 10, top = L.jacket ?? L.shirt, lp = L.pants, sk = L.skin;
  const bob = frame ? -0.3 : 0;
  const headY = 6.8 + bob;
  if (view !== 'side') {
    const lStep = frame === 1 ? -0.9 : frame === 2 ? 0.5 : 0, rStep = frame === 2 ? -0.9 : frame === 1 ? 0.5 : 0;
    // legs + shoes
    limb(g, cx - 3, 15.6, 2.7, 5.4 + lStep, lp); limb(g, cx + 0.3, 15.6, 2.7, 5.4 + rStep, shade(lp, 0.9));
    shoe(g, cx - 1.65, 21 + lStep, L.shoes); shoe(g, cx + 1.65, 21 + rStep, L.shoes);
    if (view === 'up' && L.style === 'long') hairBack(g, cx, headY, L);
    // arms swing opposite to legs
    const aL = frame === 2 ? 0.8 : frame === 1 ? -0.6 : 0, aR = frame === 1 ? 0.8 : frame === 2 ? -0.6 : 0;
    limb(g, cx - 5.6, 10.6 + aL, 2.2, 5.6, top); ell(g, cx - 4.5, 16.4 + aL, 1.05, 1.05, shade(sk, 0.95));
    limb(g, cx + 3.4, 10.6 + aR, 2.2, 5.6, shade(top, 0.95)); ell(g, cx + 4.5, 16.4 + aR, 1.05, 1.05, sk);
    // torso
    rr(g, cx - 4.3, 10.2 + bob, 8.6, 6.6, 2.2, lit(g, cx - 4.3, cx + 4.3, top));
    R0(g, cx - 4, 15.4 + bob, 8, 1.1, rgba(shade(lp, 0.6), 0.35));
    if (view === 'down') {
      if (L.jacket) { rr(g, cx - 1.2, 10.4 + bob, 2.4, 6.2, 0.6, lit(g, cx - 1.2, cx + 1.2, L.shirt)); R0(g, cx - 1.3, 10.4 + bob, PX * 1.5, 6.2, rgba(shade(top, 0.5), 0.8)); R0(g, cx + 1.2, 10.4 + bob, PX * 1.5, 6.2, rgba(shade(top, 0.5), 0.8)); }
      if (L.hood) { rr(g, cx - 3.6, 10 + bob, 7.2, 2, 1, shade(L.hood, 0.85)); }
      if (L.apron) { rr(g, cx - 3.2, 12 + bob, 6.4, 7, 1, vgrad(g, 12, 19, [shade(L.apron, 1.08), shade(L.apron, 0.85)])); R0(g, cx - 3.2, 12 + bob, 6.4, 0.5, shade(L.apron, 0.7)); }
      if (L.chain) { g.strokeStyle = '#f2c94c'; g.lineWidth = 0.55; g.beginPath(); g.arc(cx, 9.6 + bob, 2.6, 0.35, Math.PI - 0.35); g.stroke(); ell(g, cx, 12.6 + bob, 0.7, 0.8, '#ffe07a'); }
    } else {
      R0(g, cx - 3.6, 10.6 + bob, 7.2, 1, rgba(shade(top, 0.6), 0.6));
      if (L.hood) rr(g, cx - 3.2, 9.6 + bob, 6.4, 3.6, 1.6, shade(L.hood, 0.9));
    }
    // neck shadow + head
    ell(g, cx, 10.6 + bob, 2.2, 0.8, 'rgba(0,0,0,0.25)');
    if (L.hood && view === 'down') ell(g, cx, headY - 0.2, 5.6, 5.4, rgrad(g, cx, headY, 0, 6, [shade(L.hood, 1.2), L.hood, shade(L.hood, 0.7)], cx + 1.6, headY - 2));
    if (view === 'down' && L.style === 'long' && !L.hood) { rr(g, cx - 5, headY - 1, 10, 7.2, 3, rgrad(g, cx, headY, 0, 6, [L.hair, shade(L.hair, 0.65)])); }
    headShape(g, cx, headY, L, false);
    if (view === 'down') { face(g, cx, headY, L, false); if (!L.hood) hairFront(g, cx, headY, L); }
    else if (!L.hood) hairBack(g, cx, headY, L);
    if (L.hood && view === 'down') { g.save(); g.beginPath(); g.ellipse(cx, headY - 0.2, 5.6, 5.4, 0, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(cx + 3.4, headY - 1.6); g.quadraticCurveTo(cx, headY - 3.4, cx - 3.4, headY - 1.6); g.closePath(); g.fillStyle = shade(L.hood, 1.05); g.fill(); g.restore(); }
    if (L.hood && view === 'up') ell(g, cx, headY - 0.2, 5.4, 5.2, rgrad(g, cx, headY, 0, 6, [shade(L.hood, 1.2), L.hood, shade(L.hood, 0.7)], cx + 1.6, headY - 2));
  } else {
    // side view, facing right
    const back = frame === 1 ? 1 : frame === 2 ? -1 : 0;
    limb(g, cx - 1.6 - back * 1.4, 15.6, 2.6, 5.4, shade(lp, 0.82)); shoe(g, cx - 0.3 - back * 1.4, 21, L.shoes, true);
    limb(g, cx - 1.2 + back * 1.4, 15.6, 2.6, 5.4, lp); shoe(g, cx + 0.1 + back * 1.4, 21, L.shoes, true);
    rr(g, cx - 3.2, 10.2 + bob, 6.4, 6.6, 2.2, lit(g, cx - 3.2, cx + 3.2, top));
    if (L.apron) rr(g, cx + 0.8, 11.6 + bob, 2.4, 7.4, 0.8, L.apron);
    if (L.chain) ell(g, cx + 2.4, 11.4 + bob, 0.6, 0.7, '#ffe07a');
    ell(g, cx, 10.6 + bob, 2, 0.7, 'rgba(0,0,0,0.25)');
    if (L.hood) ell(g, cx - 0.6, headY - 0.2, 5.2, 5.4, rgrad(g, cx, headY, 0, 6, [shade(L.hood, 1.2), L.hood, shade(L.hood, 0.7)], cx + 1.6, headY - 2));
    if (L.style === 'long' && !L.hood) rr(g, cx - 5, headY - 1.4, 5, 8.4, 2.4, rgrad(g, cx - 2, headY, 0, 6, [L.hair, shade(L.hair, 0.65)]));
    headShape(g, cx, headY, L, true);
    face(g, cx, headY, L, true);
    if (L.hood) { g.fillStyle = shade(L.hood, 1.05); g.beginPath(); g.ellipse(cx - 0.6, headY - 0.2, 5.2, 5.4, 0, Math.PI * 0.6, Math.PI * 1.75); g.quadraticCurveTo(cx, headY - 2.4, cx - 1.6, headY + 4.6); g.closePath(); g.fill(); }
    else hairSide(g, cx, headY, L);
    // near arm swings
    g.save(); g.translate(cx + 0.2, 11 + bob); g.rotate(-back * 0.45);
    limb(g, -1.1, 0, 2.2, 5.6, shade(top, 1.02)); ell(g, 0, 5.8, 1.05, 1.05, L.skin);
    g.restore();
  }
}

function dog(g: G, L: Look, view: 'down' | 'up' | 'side', frame: number) {
  if (L.chi) { g.save(); g.translate(10, 21); g.scale(0.72, 0.72); g.translate(-10, -21); }
  dogBody(g, L, view, frame);
  if (L.chi) {
    const ear = L.hair, sw = L.jacket;
    if (view === 'side') { if (sw) ell(g, 10.5, 15, 5.4, 2.7, sw); ell(g, 15.4, 7.4, 1.5, 3.3, ear, 0.25); ell(g, 15.5, 7.8, 0.7, 2.1, shade(ear, 1.25), 0.25); }
    else {
      if (sw) { ell(g, 10, view === 'down' ? 16.4 : 15, 4.3, view === 'down' ? 2.5 : 3.6, sw); }
      for (const s of [-1, 1]) { ell(g, 10 + s * 4.6, 6.2, 1.8, 3.5, ear, s * 0.5); if (view === 'down') ell(g, 10 + s * 4.5, 6.5, 0.8, 2.2, shade(ear, 1.3), s * 0.5); }
    }
    g.restore();
  }
}
function dogBody(g: G, L: Look, view: 'down' | 'up' | 'side', frame: number) {
  const c = L.shirt, d = shade(c, 0.7), ear = L.hair, f = frame === 1 ? 0.8 : frame === 2 ? -0.8 : 0;
  const body = (x: number, y: number, rx: number, ry: number) => ell(g, x, y, rx, ry, rgrad(g, x, y, 0, Math.max(rx, ry), [shade(c, 1.2), c, d], x + rx * 0.4, y - ry * 0.5));
  if (view === 'side') {
    for (const [lx, k] of [[6, f], [8, -f], [13, -f], [15, f]]) limb(g, lx + k * 0.5, 16, 1.5, 4.6, lx === 8 || lx === 15 ? d : c);
    g.strokeStyle = c; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(5, 14); g.quadraticCurveTo(2.6, 12.4, 3 + f * 0.4, 10); g.stroke();
    body(10.5, 15, 6, 3.2);
    body(16, 11.2, 3.2, 3); ell(g, 18.6, 12.2, 1.6, 1.2, shade(c, 1.1)); ell(g, 19.8, 11.8, 0.5, 0.45, '#141414');
    ell(g, 16.8, 10.4, 0.45, 0.55, '#141414'); ell(g, 14.6, 9.8, 1.2, 2.2, ear, -0.3);
  } else if (view === 'down') {
    limb(g, 7.2, 16 + f * 0.4, 1.8, 4.8, d); limb(g, 11, 16 - f * 0.4, 1.8, 4.8, d);
    body(10, 15, 4.2, 4);
    body(10, 10, 4.6, 4.2); ell(g, 5.8, 9.4, 1.4, 2.8, ear, 0.25); ell(g, 14.2, 9.4, 1.4, 2.8, ear, -0.25);
    ell(g, 10, 12.4, 2.2, 1.6, shade(c, 1.25)); ell(g, 10, 11.6, 0.8, 0.6, '#141414');
    for (const s of [-1, 1]) { ell(g, 10 + s * 1.9, 9.2, 0.6, 0.7, '#141414'); ell(g, 10 + s * 1.9 + 0.2, 8.9, 0.2, 0.2, '#fff'); }
  } else {
    limb(g, 7.2, 16, 1.8, 4.8, d); limb(g, 11, 16, 1.8, 4.8, d);
    g.strokeStyle = c; g.lineWidth = 1.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(10, 18); g.quadraticCurveTo(10 + f, 21, 10.6 + f, 22); g.stroke();
    body(10, 15, 4.4, 4.6); body(10, 9.6, 4.4, 4); ell(g, 5.8, 9, 1.4, 2.6, ear, 0.25); ell(g, 14.2, 9, 1.4, 2.6, ear, -0.25);
  }
}

/** Soft dark outline around everything drawn on src (sprite readability on busy backgrounds) */
function outlined(src: HTMLCanvasElement): HTMLCanvasElement {
  const sil = mkCanvas(SW, SH);
  blit(sil.g, src, 0, 0);
  sil.g.globalCompositeOperation = 'source-in'; sil.g.fillStyle = OUT; sil.g.fillRect(0, 0, SW, SH);
  const out = mkCanvas(SW, SH);
  const o = 0.55;
  for (const [dx, dy] of [[-o, 0], [o, 0], [0, -o], [0, o], [-o * 0.7, -o * 0.7], [o * 0.7, -o * 0.7], [-o * 0.7, o * 0.7], [o * 0.7, o * 0.7]]) blit(out.g, sil.c, dx, dy);
  blit(out.g, src, 0, 0);
  return out.c;
}

const cache = new Map<string, HTMLCanvasElement>();
export function looksKey(L: Look) { return JSON.stringify(L); }
/** frame: 0 stand, 1 left step, 2 right step */
export function charSprite(L: Look, dir: Dir, frame: number): HTMLCanvasElement {
  const key = looksKey(L) + dir + frame;
  let c = cache.get(key);
  if (!c) {
    const view = dir === 'left' || dir === 'right' ? 'side' : dir;
    const m = mkCanvas(SW, SH);
    if (dir === 'left') { m.g.translate(SW, 0); m.g.scale(-1, 1); }
    (L.kind === 'dog' ? dog : human)(m.g, L, view as any, frame);
    c = outlined(m.c);
    cache.set(key, c);
  }
  return c;
}
void D;
