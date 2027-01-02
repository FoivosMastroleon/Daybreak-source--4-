// Items (the ITEMS section of the menu, or I): three tabs of cards with drawn icons.
// ITEMS = food, drinks and tools you can use · GEAR = what you own and who wears it · KEY ITEMS = story things you carry.
import { enchOf, enchName, EL, lines, ROMAN } from './enchant';
import { GEAR as GEAR_, GEAR_CATS, gearCat, GearCat } from './data';
import { whyNot, dropOne } from './drops';
import { LW, LH, input, pads } from './core';
import { Hi, UI_C, panel, cutRect, slant } from './ui';
import { ink, backdrop, glide, since, hints, foot, cap, tag, capW } from './kit';
import { ITEMS, GEAR, EFFECTS, healOf, statOf } from './data';
import { mannequin, wornWith, setLine } from './wearview';
import type { Game } from './game';
import { sfx } from './sfx';

export interface Entry { tab: number; id: string; name: string; count?: number; icon: string; color: string; desc: string; stat?: string; note?: string; use?: string }

/** story things, shown while you actually have them */
const KEY: { name: string; icon: string; color: string; desc: string; has: (g: Game) => boolean }[] = [
  { name: 'Phone', icon: 'phone', color: '#2a2e3a', desc: 'Cracked screen, 4% battery since 2022. Somehow it always has signal for bad news.', has: () => true },
  { name: 'House Keys', icon: 'keys', color: '#d8b040', desc: 'Home is on Daybreak Square. Four locks, three of them broken.', has: () => true },
  { name: 'Pinky\'s Bag', icon: 'duffel', color: '#2a2a30', desc: 'Heavy. Zipped. Johnny\'s business, not yours. Don\'t open it.', has: g => !!g.flag('hasBag') },
  { name: 'Laptop', icon: 'laptop', color: '#9aa0aa', desc: 'Somebody else\'s laptop. The wallpaper is a photo of a boat.', has: g => !!g.flag('hasLaptop') },
  { name: 'Card Cloner', icon: 'device', color: '#3a3f4a', desc: 'A card skimmer. On the back, a sticker: "PROPERTY OF BYTE ME".', has: g => !!g.flag('hasCloner') },
  { name: 'Dolphin Zero', icon: 'dolphin', color: '#f08a2a', desc: 'A tiny hacking gadget shaped like a dolphin. It beeps when it\'s happy.', has: g => !!g.flag('hasDolphin') },
  { name: 'Hard Drive', icon: 'drive', color: '#5a606a', desc: 'Vincent\'s hard drive. Everything Byte Me ever did, on 2 terabytes.', has: g => !!g.flag('hasDrive') },
  { name: 'Inspector\'s Notebook', icon: 'box', color: '#2a2a30', desc: 'Forty-one violations, a point system, and two pages that aren\'t neat at all.', has: g => !!g.flag('o2Book') && !g.flag('gameDone') },
  { name: 'Sample B', icon: 'coin', color: '#c86a3a', desc: 'Sauce on top, glitter at the bottom. The label says: NOT FOOD.', has: g => !!g.flag('o2Roof') && !g.flag('gameDone') },
  { name: 'Hank\'s String', icon: 'coin', color: '#9ad8ff', desc: 'Ten nights that nobody stole, tied in a circle. Wear it and you stay who you are.', has: g => !!g.flag('o5String') },
  { name: 'Brass Door Handle', icon: 'keys', color: '#d8a840', desc: 'Put it on any door. It won\'t be that door anymore.', has: g => !!g.flag('hasHandle') && !g.flag('gameDone') },
  { name: 'Pistol', icon: 'gun', color: '#2a2a2a', desc: 'Heavy and cold. Only comes out in the worst moments.', has: g => !!g.flag('hasGun') },
  { name: 'The Lucky Dollar', icon: 'coin', color: '#c8ccd4', desc: 'A silver dollar, 1794. Mr BadLuck\'s lucky coin. The eagle on the back is still judging you.', has: g => !!g.flag('hasOwl') && ((g.flag('bl') || 0) as number) <= 2 },
  { name: 'Frank\'s "Vitamins"', icon: 'box', color: '#c8b8a0', desc: 'A small package for Frank on Creek St. You don\'t ask, he doesn\'t tell.', has: g => !!g.flag('frankPkg') && g.flag('job_frank1') === 'active' },
  { name: 'Carburetor', icon: 'gear', color: '#a0a8b0', desc: 'For a 1974 Vespa. It worked in 1994. Probably still does.', has: g => !!g.flag('blCarb') && !g.flag('vespaFixed') },
  { name: 'Vespa Keys', icon: 'keys', color: '#9fd4c4', desc: 'Mr BadLuck\'s Vespa, mint green, 1974. It\'s parked outside The Map, and it\'s yours.', has: g => !!g.flag('vespaFixed') },
  { name: 'Plaster Foot', icon: 'foot', color: '#ece6da', desc: 'Underneath: "MADE IN TAIWAN". A good foot.', has: g => !!g.flag('blRevengeDone') },
];
const TABS = ['ITEMS', 'GEAR', 'KEY ITEMS'];

/** weapons look like themselves, clothes have the colour of the clothes */
export const gearIcon = (id: string) => id === 'taser' ? 'fist' : GEAR[id].slot === 'weapon' ? 'w_' + (WEAPONS_[id] || 'club') : ({ outfit: 'shirt', shoes: 'shoe', pants: SHORTS.has(id) ? 'shorts' : 'pants', head: id === 'helmet' ? 'helmet' : 'cap', back: 'pack', acc: 'coin', eyes: 'shades', face: 'mask', skin: 'shirt', cloak: 'cloak' } as Record<string, string>)[GEAR[id].slot];
const WEAPONS_: Record<string, string> = { knuckles: 'knuckles', pan: 'pan', club: 'club', knife: 'knife', chain: 'chain', bat: 'bat', nunchaku: 'nunchaku', golf: 'golf', machete: 'knife', taser: 'taser', hammer: 'hammer', bottles: 'bottle', crowbar: 'crowbar', bigblunt: 'blunt', sceptre: 'sceptre', starcaller: 'starcaller' };
const SHORTS = new Set(['hoops', 'cutoffs', 'boardies', 'utility']);
const GCOL: Record<string, string> = { helmet: '#c8282a', backpack: '#2f4a6a', bucket: '#c9b88e', jeans: '#4a6c9c', ripped: '#3a3c46', cargos: '#7a7a4c', joggers: '#4a4e58', plaids: '#b8382e', chaps: '#2c2a30', hoops: '#d8542a', cutoffs: '#6f94c0', boardies: '#1f9aa8', utility: '#b09a6a', hoodie: '#3a3a44', tracksuit: '#2a4aa8', leather: '#4a2e22', tiedye: '#c84ad8', crewhood: '#a82020', cghood: '#7a2238', puffer: '#e8622a', bomber: '#2a6a4c', jersey: '#f4f2ea', hivis: '#d8f03a', raincoat: '#f2b81a', suit: '#3a4050', robe: '#8aa0b8', mail: '#9aa2ae', varsity: '#7a1a2a', nightcloak: '#2c4680', sk_ember: '#e8622a', sk_mirror: '#d4d8ea', glowsticks: '#3aff8a' };
export const gearColor = (id: string) => GEAR[id].slot === 'weapon' ? '#b9c0c8' : GCOL[id] || (['#4cc9f0', '#e8a13a', '#6ac86a', '#e0608a', '#c88af0', '#e8e4d8'][[...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]);
export function entries(g: Game, tab: number): Entry[] {
  if (tab === 0) return Object.keys(g.save.bag).filter(k => g.save.bag[k] > 0 && ITEMS[k]).map(k => {
    const it = ITEMS[k];
    const stat = ['stariron', 'moonglass', 'dreamglass'].includes(k) ? 'ENCHANTS GEAR: GLADYS, THE FORGE' : it.drug === 'coke' ? 'SPEED · 45s' : it.drug === 'lsd' ? 'NO PAIN · 75s' : it.drug === 'pey' ? 'SPIRIT SIGHT · 90s' : it.drug === 'dmt' ? 'THE COMMITTEE · 40s' : it.drug === 'mdma' ? 'NO ENEMIES · 60s' : it.drug === 'xtc' ? 'HAPPY FEET · 50s' : it.zoap ? 'SUPERPOWERS · 90s' : it.party ? 'FULL HEAL · CREW' : it.stars ? '-1 STAR' : it.recruit ? 'RECRUIT' : `+${healOf(k, statOf(g.save.party[0], 'hp'))} HP${it.speed ? ' · FAST' : ''}`;
    return { tab, id: k, name: it.name, count: g.save.bag[k], icon: it.icon, color: it.color, desc: it.desc, stat, use: it.recruit ? undefined : 'USE' };
  });
  if (tab === 1) {
    const out: Entry[] = [];
    const st = (id: string) => { const d = GEAR[id]; return [d.atk && `ATK ${d.atk! > 0 ? "+" : ""}${d.atk}`, d.def && `DEF ${d.def! > 0 ? "+" : ""}${d.def}`, d.spd && `SPD ${d.spd! > 0 ? "+" : ""}${d.spd}`, d.effect && (EFFECTS[d.effect]?.[0] || d.effect.toUpperCase())].filter(Boolean).join(' · ') || (d.slot === 'skin' ? 'SKIN: A LOOK, WORN OVER YOUR CLOTHES' : d.slot === 'cloak' ? 'CLOAK: GOES OVER ANYTHING' : ''); };
    const icon = gearIcon;
    for (const f of g.save.party) for (const [, id] of Object.entries(f.gear || {})) if (id && GEAR[id]) out.push({ tab, id, name: GEAR[id].name, icon: icon(id), color: gearColor(id), desc: GEAR[id].desc, stat: st(id), note: `ON ${f.name}`, use: 'TAKE OFF' });
    const bag = g.save.gearBag || {};
    for (const id of Object.keys(bag)) if (bag[id] > 0 && GEAR[id]) out.push({ tab, id, name: GEAR[id].name, count: bag[id], icon: icon(id), color: gearColor(id), desc: GEAR[id].desc, stat: st(id), use: 'EQUIP' });
    const at = (e: Entry) => GEAR_CATS.findIndex(c => c[0] === gearCat(e.id)); return out.map((e, i) => ({ e, i })).sort((a, b) => at(a.e) - at(b.e) || (a.e.note ? 0 : 1) - (b.e.note ? 0 : 1) || a.i - b.i).map(q => q.e);   // weapons together, hoodies together; what you have on comes first in each
  }
  return KEY.filter(k => k.has(g)).map(k => ({ tab, id: k.name, name: k.name, icon: k.icon, color: k.color, desc: k.desc }));
}

/** little vector icons, drawn at device resolution */
export function drawIcon(g: CanvasRenderingContext2D, icon: string, cx: number, cy: number, s: number, c: string) {
  const R = (x: number, y: number, w: number, h: number, col: string, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect ? g.roundRect(cx + x * s, cy + y * s, w * s, h * s, r * s) : g.rect(cx + x * s, cy + y * s, w * s, h * s); g.fill(); };
  const E = (x: number, y: number, rx: number, ry: number, col: string) => { g.fillStyle = col; g.beginPath(); g.ellipse(cx + x * s, cy + y * s, rx * s, ry * s, 0, 0, Math.PI * 2); g.fill(); };
  const shine = 'rgba(255,255,255,0.45)', dark = 'rgba(0,0,0,0.3)';
  g.save(); g.lineWidth = 0.18 * s; g.strokeStyle = 'rgba(0,0,0,0.35)';
  switch (icon) {
    case 'ring': E(0, 0, 1, 0.85, c); E(0, 0, 0.42, 0.34, '#1b1f2e'); for (let i = 0; i < 9; i++) E(Math.cos(i * 0.7) * 0.72, Math.sin(i * 0.7) * 0.6, 0.07, 0.05, '#f4ecd8'); break;
    case 'pie': g.fillStyle = c; g.beginPath(); g.moveTo(cx - s, cy + 0.6 * s); g.lineTo(cx + s, cy + 0.6 * s); g.lineTo(cx + 0.7 * s, cy - 0.5 * s); g.lineTo(cx - 0.7 * s, cy - 0.5 * s); g.closePath(); g.fill(); R(-0.6, -0.35, 1.2, 0.12, shine); for (let i = -2; i <= 2; i++) R(i * 0.3 - 0.04, -0.2, 0.08, 0.7, dark); break;
    case 'cup': R(-0.6, -0.55, 1.2, 1.4, 'rgba(230,240,255,0.35)', 0.15); R(-0.55, -0.1, 1.1, 0.9, c, 0.12); R(-0.55, -0.25, 1.1, 0.2, '#f0e4d0'); R(-0.7, -0.75, 1.4, 0.25, '#f4f4f4', 0.1); R(0.15, -1.15, 0.12, 0.5, '#e8504a'); R(-0.45, -0.4, 0.12, 1.1, shine); break;
    case 'bottle': R(-0.18, -1.05, 0.36, 0.45, c, 0.08); R(-0.45, -0.65, 0.9, 1.6, c, 0.3); R(-0.45, -0.1, 0.9, 0.5, 'rgba(255,255,255,0.75)'); R(-0.3, -0.5, 0.12, 1.2, shine); R(-0.2, -1.15, 0.4, 0.15, '#e8e8e8'); break;
    case 'can': R(-0.55, -0.85, 1.1, 1.7, c, 0.2); R(-0.55, -0.85, 1.1, 0.2, '#d8dce4', 0.1); R(-0.55, 0.68, 1.1, 0.17, '#b8bcc4', 0.1); R(-0.4, -0.55, 0.14, 1.1, shine); R(-0.05, -0.25, 0.5, 0.5, 'rgba(255,255,255,0.8)', 0.25); break;
    case 'bag': g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.7 * s, cy - 0.85 * s); g.lineTo(cx + 0.7 * s, cy - 0.85 * s); g.lineTo(cx + 0.85 * s, cy + 0.85 * s); g.lineTo(cx - 0.85 * s, cy + 0.85 * s); g.closePath(); g.fill(); R(-0.7, -0.85, 1.4, 0.18, dark); E(0, 0.1, 0.42, 0.35, '#d83a2a'); R(-0.55, -0.6, 0.12, 1.2, shine); break;
    case 'bar': R(-1, -0.45, 2, 0.9, c, 0.12); R(-1, -0.45, 0.7, 0.9, '#d8202a', 0.12); for (let i = 0; i < 3; i++) R(-0.15 + i * 0.38, -0.35, 0.3, 0.3, 'rgba(255,255,255,0.12)'); R(-0.9, -0.38, 1.8, 0.1, shine); break;
    case 'croissant': for (let i = -2; i <= 2; i++) E(i * 0.36, Math.abs(i) * 0.18, 0.32 - Math.abs(i) * 0.04, 0.42 - Math.abs(i) * 0.06, i % 2 ? c : '#c88838'); R(-0.5, -0.35, 1, 0.08, shine); break;
    case 'kit': R(-0.9, -0.7, 1.8, 1.4, '#f2f2f2', 0.2); R(-0.9, -0.7, 1.8, 0.3, '#d8d8d8', 0.2); R(-0.14, -0.4, 0.28, 0.85, '#e0282c'); R(-0.42, -0.12, 0.84, 0.28, '#e0282c'); R(-0.3, -0.95, 0.6, 0.3, '#9a9a9a', 0.1); break;
    case 'baggie': { g.fillStyle = 'rgba(240,244,255,0.85)'; g.beginPath(); g.moveTo(cx - 0.75 * s, cy - 0.5 * s); g.lineTo(cx + 0.75 * s, cy - 0.5 * s); g.lineTo(cx + 0.6 * s, cy + 0.85 * s); g.lineTo(cx - 0.6 * s, cy + 0.85 * s); g.closePath(); g.fill(); E(0, 0.35, 0.5, 0.35, '#ffffff'); R(-0.8, -0.75, 1.6, 0.25, '#d82a2a', 0.08); R(-0.55, -0.4, 0.1, 1.1, shine); break; }
    case 'tab': { R(-0.8, -0.8, 1.6, 1.6, c, 0.1); E(0, 0, 0.42, 0.42, '#f08a2a'); for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; E(Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.09, 0.09, '#e04a2a'); } E(-0.13, -0.08, 0.05, 0.07, '#2a1a10'); E(0.13, -0.08, 0.05, 0.07, '#2a1a10'); g.strokeStyle = '#2a1a10'; g.lineWidth = 0.08 * s; g.beginPath(); g.arc(cx, cy + 0.05 * s, 0.2 * s, 0.2, Math.PI - 0.2); g.stroke(); break; }
    case 'shroom': R(-0.22, 0, 0.44, 0.85, '#f4ecd8', 0.16); E(0, -0.05, 0.92, 0.3, '#e8dcc0'); g.save(); g.beginPath(); g.rect(cx - s * 1.2, cy - s * 1.2, s * 2.4, s * 1.18); g.clip(); E(0, -0.02, 0.95, 0.82, c); g.restore(); for (const [a, b, r] of [[-0.5, -0.3, 0.13], [0.05, -0.58, 0.15], [0.52, -0.28, 0.12], [-0.08, -0.2, 0.1], [-0.3, -0.62, 0.08], [0.36, -0.55, 0.07]]) E(a, b, r, r * 0.85, '#fffaf0'); break;
    case 'crystal': g.fillStyle = c; for (const [a, b, w, h, k] of [[-0.45, 0.1, 0.4, 0.75, 0.75], [0.42, 0.2, 0.36, 0.62, 0.85], [0, -0.35, 0.52, 1.2, 1]]) { g.globalAlpha = k; g.beginPath(); g.moveTo(cx + a * s, cy + (b - h * 0.5) * s); g.lineTo(cx + (a + w / 2) * s, cy + (b - h * 0.25) * s); g.lineTo(cx + (a + w / 2) * s, cy + (b + h * 0.5) * s); g.lineTo(cx + (a - w / 2) * s, cy + (b + h * 0.5) * s); g.lineTo(cx + (a - w / 2) * s, cy + (b - h * 0.25) * s); g.closePath(); g.fill(); } g.globalAlpha = 1; R(-0.16, -0.55, 0.12, 0.7, 'rgba(255,255,255,0.7)', 0.05); break;
    case 'honey': R(-0.6, -0.5, 1.2, 1.3, '#b8660a', 0.25); R(-0.52, -0.2, 1.04, 0.94, c, 0.2); R(-0.42, -0.12, 0.2, 0.7, 'rgba(255,240,190,0.5)', 0.1); R(-0.66, -0.82, 1.32, 0.36, '#f0e4c8', 0.12); R(-0.34, 0.12, 0.68, 0.34, '#fff4d8', 0.06); E(0, 0.29, 0.13, 0.1, '#33200f'); break;
    case 'rune': g.fillStyle = '#6a7078'; g.beginPath(); g.moveTo(cx - 0.62 * s, cy + 0.95 * s); g.lineTo(cx - 0.7 * s, cy - 0.35 * s); g.quadraticCurveTo(cx - 0.45 * s, cy - 1.05 * s, cx + 0.1 * s, cy - 1.0 * s); g.quadraticCurveTo(cx + 0.7 * s, cy - 0.9 * s, cx + 0.66 * s, cy - 0.2 * s); g.lineTo(cx + 0.6 * s, cy + 0.95 * s); g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = 0.17 * s; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx - 0.05 * s, cy + 0.6 * s); g.lineTo(cx - 0.05 * s, cy - 0.65 * s); g.lineTo(cx + 0.32 * s, cy - 0.3 * s); g.lineTo(cx - 0.05 * s, cy + 0.02 * s); g.moveTo(cx - 0.05 * s, cy - 0.65 * s); g.lineTo(cx - 0.4 * s, cy - 0.3 * s); g.stroke(); break;
    case 'molly': { g.fillStyle = '#f2ece0'; g.beginPath(); g.moveTo(cx - s, cy + 0.1 * s); g.lineTo(cx - 0.15 * s, cy - 0.75 * s); g.lineTo(cx + s, cy + 0.05 * s); g.lineTo(cx + 0.1 * s, cy + 0.9 * s); g.closePath(); g.fill(); g.strokeStyle = 'rgba(120,90,60,0.35)'; g.lineWidth = 0.06 * s; g.beginPath(); g.moveTo(cx - s, cy + 0.1 * s); g.lineTo(cx + s, cy + 0.05 * s); g.stroke(); for (const [a, b, r, q] of [[-0.25, 0.08, 0.3, c], [0.2, -0.08, 0.26, '#f6dcb8'], [0.08, 0.32, 0.22, '#d8a878'], [0.42, 0.18, 0.14, '#fff0d8'], [-0.5, 0.18, 0.12, '#f6dcb8']] as [number, number, number, string][]) { g.fillStyle = q; g.beginPath(); g.moveTo(cx + a * s, cy + (b - r) * s); g.lineTo(cx + (a + r * 0.8) * s, cy + (b - r * 0.2) * s); g.lineTo(cx + (a + r * 0.5) * s, cy + (b + r * 0.8) * s); g.lineTo(cx + (a - r * 0.7) * s, cy + (b + r * 0.6) * s); g.lineTo(cx + (a - r * 0.8) * s, cy + (b - r * 0.3) * s); g.closePath(); g.fill(); } break; }
    case 'pill': { E(0, 0.1, 0.95, 0.9, '#c84a88'); E(0, 0, 0.95, 0.86, c); E(0, -0.03, 0.78, 0.69, '#ff94c8'); E(-0.08, 0.16, 0.36, 0.23, '#c84a88'); E(0.2, -0.16, 0.19, 0.19, '#c84a88'); g.fillStyle = '#c84a88'; g.beginPath(); g.moveTo(cx + 0.34 * s, cy - 0.2 * s); g.lineTo(cx + 0.58 * s, cy - 0.1 * s); g.lineTo(cx + 0.34 * s, cy - 0.06 * s); g.closePath(); g.fill(); g.beginPath(); g.moveTo(cx - 0.36 * s, cy + 0.12 * s); g.lineTo(cx - 0.58 * s, cy - 0.06 * s); g.lineTo(cx - 0.2 * s, cy + 0.02 * s); g.closePath(); g.fill(); E(0.23, -0.2, 0.04, 0.04, '#ffd0e6'); break; }
    case 'cactus': { E(0, 0.1, 0.85, 0.65, c); E(0, -0.05, 0.6, 0.45, '#9ac878'); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; E(Math.cos(a) * 0.45, Math.sin(a) * 0.3, 0.07, 0.07, '#f4ecd8'); } E(0, -0.1, 0.15, 0.12, '#f4a0c0'); break; }
    case 'nug': {
      for (const [x, y, r, col] of [[-0.35, 0.25, 0.55, c], [0.3, 0.2, 0.5, '#6aa83a'], [0, -0.3, 0.55, '#9ad85a'], [0.05, 0.45, 0.4, '#7a4ab8']] as [number, number, number, string][]) E(x, y, r, r * 0.9, col);
      for (let i = 0; i < 14; i++) E(Math.cos(i * 2.4) * 0.6, Math.sin(i * 2.4) * 0.55, 0.07, 0.05, i % 2 ? '#f08a3a' : '#f4f0e0');
      for (let i = 0; i < 8; i++) E(Math.cos(i * 1.7) * 0.35 - 0.1, Math.sin(i * 1.7) * 0.3 - 0.1, 0.05, 0.05, 'rgba(255,255,255,0.8)');
      break;
    }
    case 'cap': E(0, 0.05, 0.85, 0.6, c); R(-0.85, 0.05, 1.7, 0.6, 'rgba(0,0,0,0)'); R(-1.05, 0.25, 1.4, 0.28, shadeHex(c), 0.14); R(-0.6, -0.1, 0.5, 0.22, '#141414', 0.1); R(0.05, -0.1, 0.5, 0.22, '#141414', 0.1); break;
    case 'phone': R(-0.5, -0.95, 1, 1.9, '#14161c', 0.16); R(-0.4, -0.8, 0.8, 1.5, '#3a6ad0', 0.06); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(cx - 0.3 * s, cy - 0.6 * s); g.lineTo(cx + 0.1 * s, cy - 0.1 * s); g.lineTo(cx - 0.05 * s, cy + 0.3 * s); g.stroke(); break;
    case 'keys': g.strokeStyle = c; g.lineWidth = 0.18 * s; g.beginPath(); g.arc(cx - 0.35 * s, cy - 0.3 * s, 0.38 * s, 0, Math.PI * 2); g.stroke(); R(-0.05, -0.38, 1, 0.18, c); R(0.6, -0.38, 0.14, 0.42, c); R(0.3, -0.38, 0.12, 0.32, c); E(-0.35, -0.3, 0.12, 0.12, '#1b1f2e'); break;
    case 'duffel': R(-1, -0.45, 2, 1.1, c, 0.45); R(-1, -0.05, 2, 0.12, '#6a6a72'); g.strokeStyle = '#8a8a92'; g.beginPath(); g.arc(cx, cy - 0.45 * s, 0.45 * s, Math.PI, 0); g.stroke(); break;
    case 'laptop': R(-0.85, -0.8, 1.7, 1.1, '#2a2e38', 0.1); R(-0.72, -0.68, 1.44, 0.85, '#5aa0d8'); R(-1.05, 0.3, 2.1, 0.32, c, 0.1); break;
    case 'device': R(-0.65, -0.9, 1.3, 1.8, c, 0.2); R(-0.45, -0.7, 0.9, 0.55, '#7ad87a', 0.05); R(-0.75, 0.05, 1.5, 0.14, '#111'); for (let i = 0; i < 3; i++) R(-0.4 + i * 0.3, 0.35, 0.2, 0.2, '#8a90a0', 0.05); break;
    case 'dolphin': E(0, 0.1, 0.95, 0.5, c); E(0.75, -0.05, 0.4, 0.22, c); g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.1 * s, cy - 0.3 * s); g.lineTo(cx + 0.15 * s, cy - 0.85 * s); g.lineTo(cx + 0.35 * s, cy - 0.3 * s); g.fill(); E(0.45, -0.05, 0.08, 0.08, '#14161c'); R(-0.6, 0.05, 0.9, 0.15, shine); break;
    case 'drive': R(-0.85, -0.6, 1.7, 1.2, c, 0.15); E(-0.15, 0, 0.42, 0.42, '#8a90a0'); E(-0.15, 0, 0.1, 0.1, '#2a2e38'); R(0.45, 0.25, 0.25, 0.12, '#5ad85a'); break;
    case 'gun': R(-0.95, -0.45, 1.6, 0.45, c, 0.08); R(-0.55, -0.05, 0.45, 0.85, c, 0.1); R(-0.95, -0.42, 1.55, 0.1, 'rgba(255,255,255,0.25)'); break;
    case 'coin': E(0, 0, 0.9, 0.9, '#8a8e96'); E(0, 0, 0.78, 0.78, c); E(0.1, -0.05, 0.3, 0.4, '#8a8e96'); E(0.12, -0.2, 0.07, 0.07, '#2a2e38'); E(0.3, -0.2, 0.07, 0.07, '#2a2e38'); break;
    case 'box': R(-0.8, -0.6, 1.6, 1.3, c, 0.08); R(-0.8, -0.6, 1.6, 0.35, 'rgba(255,255,255,0.18)'); R(-0.08, -0.6, 0.16, 1.3, '#8a6a3a'); break;
    case 'gear': E(0, 0, 0.9, 0.9, c); for (let i = 0; i < 8; i++) R(Math.cos(i * 0.785) * 0.85 - 0.14, Math.sin(i * 0.785) * 0.85 - 0.14, 0.28, 0.28, c); E(0, 0, 0.35, 0.35, '#1b1f2e'); break;
    case 'foot': E(0, 0.2, 0.55, 0.75, c); for (let i = 0; i < 5; i++) E(-0.4 + i * 0.2, -0.6 + Math.abs(i - 1.5) * 0.08, 0.1, 0.12, c); break;
    case 'fist': E(0, 0, 0.8, 0.7, '#e8bc94'); for (let i = 0; i < 4; i++) E(-0.45 + i * 0.3, -0.45, 0.16, 0.16, '#c8a07a'); R(-0.7, -0.55, 1.4, 0.25, '#c8a838', 0.1); break;
    case 'shirt': g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.4 * s, cy - 0.85 * s); g.lineTo(cx - s, cy - 0.45 * s); g.lineTo(cx - 0.75 * s, cy - 0.1 * s); g.lineTo(cx - 0.55 * s, cy - 0.2 * s); g.lineTo(cx - 0.55 * s, cy + 0.85 * s); g.lineTo(cx + 0.55 * s, cy + 0.85 * s); g.lineTo(cx + 0.55 * s, cy - 0.2 * s); g.lineTo(cx + 0.75 * s, cy - 0.1 * s); g.lineTo(cx + s, cy - 0.45 * s); g.lineTo(cx + 0.4 * s, cy - 0.85 * s); g.closePath(); g.fill(); break;
    case 'cloak': g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.35 * s, cy - 0.9 * s); g.quadraticCurveTo(cx, cy - 0.65 * s, cx + 0.35 * s, cy - 0.9 * s); g.quadraticCurveTo(cx + 0.62 * s, cy, cx + 0.9 * s, cy + 0.85 * s); g.quadraticCurveTo(cx + 0.45 * s, cy + 0.68 * s, cx, cy + 0.88 * s); g.quadraticCurveTo(cx - 0.45 * s, cy + 0.68 * s, cx - 0.9 * s, cy + 0.85 * s); g.quadraticCurveTo(cx - 0.62 * s, cy, cx - 0.35 * s, cy - 0.9 * s); g.fill(); E(0, -0.72, 0.16, 0.16, '#d08a4a'); E(0, 0.1, 0.22, 0.22, shine); break;
    case 'shades': R(-1, -0.4, 0.9, 0.6, '#15161a', 0.2); R(0.1, -0.4, 0.9, 0.6, '#15161a', 0.2); R(-0.15, -0.3, 0.3, 0.14, '#15161a'); R(-0.85, -0.3, 0.25, 0.14, shine, 0.05); R(0.25, -0.3, 0.25, 0.14, shine, 0.05); break;
    case 'mask': E(0, 0, 0.75, 0.9, c); E(-0.3, -0.12, 0.18, 0.12, '#15161a'); E(0.3, -0.12, 0.18, 0.12, '#15161a'); R(-0.28, 0.35, 0.56, 0.1, dark, 0.05); break;
    case 'w_knuckles': g.lineWidth = 0.22 * s; g.strokeStyle = '#e8c04a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(cx + (-0.66 + i * 0.44) * s, cy - 0.15 * s, 0.2 * s, 0.24 * s, 0, 0, 7); g.stroke(); } R(-0.8, 0.12, 1.6, 0.42, '#c8a038', 0.18); break;
    case 'w_blunt': { g.save(); g.translate(cx, cy); g.rotate(-0.78); g.fillStyle = '#7a5230'; g.beginPath(); g.moveTo(-0.95 * s, -0.13 * s); g.lineTo(0.72 * s, -0.27 * s); g.lineTo(0.72 * s, 0.27 * s); g.lineTo(-0.95 * s, 0.13 * s); g.closePath(); g.fill(); g.strokeStyle = 'rgba(40,24,12,0.55)'; g.lineWidth = 0.06 * s; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo((-0.6 + i * 0.28) * s, -0.2 * s); g.lineTo((-0.45 + i * 0.28) * s, 0.2 * s); g.stroke(); } [['#d8402a', 0], ['#f2c230', 1], ['#3aa850', 2]].forEach(([q, i]) => { g.fillStyle = q as string; g.fillRect((-0.5 + (i as number) * 0.1) * s, -0.18 * s, 0.1 * s, 0.36 * s); }); g.fillStyle = '#e8dcc0'; g.fillRect(-1.05 * s, -0.13 * s, 0.24 * s, 0.26 * s); g.fillStyle = '#ff7a1f'; g.beginPath(); g.ellipse(0.74 * s, 0, 0.12 * s, 0.27 * s, 0, 0, 7); g.fill(); g.fillStyle = '#ffe08a'; g.beginPath(); g.ellipse(0.77 * s, 0, 0.06 * s, 0.14 * s, 0, 0, 7); g.fill(); g.restore(); break; }
    case 'w_starcaller': { g.save(); g.translate(cx, cy); g.strokeStyle = '#aab4c4'; g.lineWidth = 0.13 * s; g.setLineDash([0.17 * s, 0.09 * s]); g.beginPath(); g.moveTo(-0.95 * s, 0.75 * s); g.quadraticCurveTo(-0.35 * s, 0.85 * s, 0.05 * s, 0.1 * s); g.stroke(); g.setLineDash([]); g.fillStyle = '#ff8a3a'; g.globalAlpha = 0.35; g.beginPath(); g.arc(0.4 * s, -0.35 * s, 0.68 * s, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = '#2c2a36'; g.beginPath(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, r = (i % 2 ? 0.4 : 0.52) * s; g.lineTo(0.4 * s + Math.cos(a) * r, -0.35 * s + Math.sin(a) * r); } g.closePath(); g.fill(); g.strokeStyle = '#ffb45a'; g.lineWidth = 0.07 * s; g.beginPath(); g.moveTo(0.15 * s, -0.5 * s); g.lineTo(0.4 * s, -0.3 * s); g.lineTo(0.36 * s, -0.02 * s); g.moveTo(0.4 * s, -0.3 * s); g.lineTo(0.68 * s, -0.42 * s); g.stroke(); g.restore(); break; }
    case 'w_sceptre': { g.save(); g.translate(cx, cy); g.rotate(-0.78); g.fillStyle = '#d8a838'; g.beginPath(); g.roundRect(-1 * s, -0.08 * s, 1.35 * s, 0.16 * s, 0.07 * s); g.fill(); g.fillStyle = '#8a5ad8'; for (let i = 0; i < 3; i++) g.fillRect((-0.8 + i * 0.32) * s, -0.1 * s, 0.1 * s, 0.2 * s); ['#ff5a8a', '#ffb03a', '#5ad86a', '#4ab8ff', '#b06aff', '#ff7ae0'].forEach((q, i) => { g.save(); g.translate(0.58 * s, 0); g.rotate(i * 1.047); g.fillStyle = q; g.beginPath(); g.ellipse(0, -0.27 * s, 0.13 * s, 0.24 * s, 0, 0, 7); g.fill(); g.restore(); }); g.fillStyle = '#ffffff'; g.beginPath(); g.arc(0.58 * s, 0, 0.16 * s, 0, 7); g.fill(); g.fillStyle = '#1a1420'; g.beginPath(); g.arc(0.61 * s, 0, 0.075 * s, 0, 7); g.fill(); g.restore(); break; }
    case 'w_pan': E(-0.25, -0.2, 0.7, 0.7, '#5a616c'); E(-0.25, -0.2, 0.52, 0.52, '#333841'); g.save(); g.translate(cx + 0.3 * s, cy + 0.3 * s); g.rotate(0.78); g.fillStyle = '#6a4426'; g.fillRect(0, -0.12 * s, 0.85 * s, 0.24 * s); g.restore(); break;
    case 'w_club': case 'w_bat': case 'w_golf': case 'w_crowbar': case 'w_hammer': case 'w_knife': case 'w_nunchaku': case 'w_taser': case 'w_bottle': case 'w_chain': {
      g.save(); g.translate(cx, cy); g.rotate(-0.78); const P = (x: number, y: number, w: number, h: number, col: string, r = 0) => { g.fillStyle = col; g.beginPath(); g.roundRect(x * s, y * s, w * s, h * s, r * s); g.fill(); };
      if (icon === 'w_club') { P(-0.95, -0.12, 1.1, 0.24, '#7a4a26', 0.1); P(0, -0.2, 1.0, 0.4, '#9a6232', 0.2); } else if (icon === 'w_bat') { P(-1, -0.1, 0.9, 0.2, '#c8945a', 0.08); P(-0.2, -0.19, 1.2, 0.38, '#d8a868', 0.19); P(-1.05, -0.15, 0.14, 0.3, '#8a5a32', 0.06); }
      else if (icon === 'w_golf') { P(-1, -0.06, 1.7, 0.12, '#c8ccd4', 0.05); P(-1, -0.1, 0.5, 0.2, '#2a2d33', 0.08); P(0.6, -0.1, 0.32, 0.55, '#9aa0a8', 0.08); } else if (icon === 'w_crowbar') { P(-0.9, -0.09, 1.7, 0.18, '#c8402a', 0.08); P(0.66, -0.4, 0.18, 0.48, '#c8402a', 0.08); }
      else if (icon === 'w_hammer') { P(-1, -0.1, 1.5, 0.2, '#8a5a32', 0.08); P(0.4, -0.55, 0.42, 1.1, '#9aa0a8', 0.08); } else if (icon === 'w_knife') { P(-0.9, -0.14, 0.66, 0.28, '#3a2a1e', 0.1); P(-0.26, -0.24, 0.1, 0.48, '#8a9098'); g.fillStyle = '#dfe6ee'; g.beginPath(); g.moveTo(-0.16 * s, -0.17 * s); g.lineTo(0.7 * s, -0.17 * s); g.lineTo(1.0 * s, 0.17 * s); g.lineTo(-0.16 * s, 0.17 * s); g.fill(); }
      else if (icon === 'w_nunchaku') { P(-1, -0.5, 0.95, 0.24, '#b0522a', 0.1); P(0.05, 0.26, 0.95, 0.24, '#b0522a', 0.1); g.strokeStyle = '#c8ccd4'; g.lineWidth = 0.1 * s; g.beginPath(); g.moveTo(-0.05 * s, -0.38 * s); g.quadraticCurveTo(0.4 * s, 0, 0.05 * s, 0.38 * s); g.stroke(); } else if (icon === 'w_taser') { P(-0.8, -0.3, 1.2, 0.55, '#f2c81a', 0.12); P(-0.75, 0.1, 0.45, 0.65, '#2a2d33', 0.1); P(0.4, -0.22, 0.2, 0.12, '#9aa0a8'); P(0.4, 0.02, 0.2, 0.12, '#9aa0a8'); g.strokeStyle = '#7ad8ff'; g.lineWidth = 0.09 * s; g.beginPath(); g.moveTo(0.64 * s, -0.16 * s); g.lineTo(0.8 * s, -0.02 * s); g.lineTo(0.68 * s, 0); g.lineTo(0.86 * s, 0.14 * s); g.stroke(); }
      else if (icon === 'w_bottle') { P(-0.8, -0.28, 1.1, 0.56, '#3a8a4a', 0.16); P(0.2, -0.13, 0.7, 0.26, '#3a8a4a', 0.08); P(-0.55, -0.28, 0.5, 0.56, '#f0ead8'); } else { g.strokeStyle = '#aab0b8'; g.lineWidth = 0.13 * s; for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse((-0.8 + i * 0.4) * s, (i % 2 ? 0.08 : -0.08) * s, 0.26 * s, 0.17 * s, 0, 0, 7); g.stroke(); } }
      g.restore(); break; }
    case 'pants': case 'shorts': { const b = icon === 'pants' ? 0.9 : 0.35, o = icon === 'pants' ? 0.62 : 0.82; g.fillStyle = c; g.beginPath(); g.moveTo(cx - 0.52 * s, cy - 0.88 * s); g.lineTo(cx + 0.52 * s, cy - 0.88 * s); g.lineTo(cx + o * s, cy + b * s); g.lineTo(cx + 0.14 * s, cy + b * s); g.lineTo(cx, cy - 0.2 * s); g.lineTo(cx - 0.14 * s, cy + b * s); g.lineTo(cx - o * s, cy + b * s); g.closePath(); g.fill(); R(-0.52, -0.88, 1.04, 0.2, dark); break; }
    case 'helmet': E(0, 0, 0.9, 0.88, c); R(-0.92, -0.28, 1.35, 0.5, '#141a22', 0.2); R(-0.8, -0.2, 0.5, 0.14, shine, 0.06); R(-0.5, 0.6, 1.1, 0.2, dark, 0.08); break;
    case 'pack': R(-0.68, -0.7, 1.36, 1.55, c, 0.35); R(-0.5, 0.1, 1.0, 0.58, dark, 0.14); R(-0.22, -0.95, 0.44, 0.3, dark, 0.12); R(-0.3, -0.25, 0.6, 0.12, '#ff8a2a', 0.05); break;
    case 'shoe': R(-0.9, -0.1, 1.8, 0.65, c, 0.3); R(-0.9, -0.55, 0.9, 0.7, c, 0.3); R(-0.95, 0.42, 1.9, 0.2, '#f4f4f4', 0.1); break;
    default: E(0, 0, 0.8, 0.8, c);
  }
  g.restore();
}
function shadeHex(c: string) { const n = parseInt(c.slice(1), 16), f = (v: number) => Math.round(v * 0.7); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; }

export class InvView {
  /** the row of tabs has the cursor */ bar = false; /** the row of kinds under GEAR has it */ kinds = false; kind: GearCat | 'all' = 'all'; private keep = [0, 0, 0]; private nav = false;
  tab = 0; sel = 0; scroll = 0; t = 0; busy = false; dropT = -9;
  private res: ((e: Entry | null) => void) | null = null;
  constructor(public g: Game) {}
  next(): Promise<Entry | null> { return new Promise(r => { this.res = r; }); }
  list() { const L = entries(this.g, this.tab); return this.tab === 1 && this.kind !== 'all' ? L.filter(e => gearCat(e.id) === this.kind) : L; }
  /** the kinds of gear and how many you have of each */
  private chips(): { k: GearCat | 'all'; name: string; n: number }[] { const L = entries(this.g, 1); return [{ k: 'all' as const, name: 'All', n: L.length }, ...GEAR_CATS.map(([k, name]) => ({ k, name, n: L.filter(e => gearCat(e.id) === k).length }))]; }
  private setKind(d: number) { const C = this.chips(); let i = C.findIndex(c => c.k === this.kind); for (let q = 0; q < C.length; q++) { i = (i + d + C.length) % C.length; if (C[i].n || C[i].k === 'all') break; } this.kind = C[i].k; this.sel = 0; this.scroll = 0; sfx.play('move'); }
  private setTab(d: number) { this.keep[this.tab] = this.sel; this.tab = (this.tab + d + TABS.length) % TABS.length; this.sel = this.keep[this.tab]; this.scroll = 0; this.kinds = false; sfx.play('move'); }
  update(dt: number) {
    this.t += dt;
    if (this.g.ui.toasts.length && !this.busy && this.t - this.dropT > 1.6) this.g.ui.toasts = []; // keep the screen clean (a drop says so for a moment)
    if (this.busy || this.g.ui.active || !this.res) return;
    const L = this.list(), C = this.tab === 1 ? 4 : 5;
    if (input.hit('x') || input.hit('map')) this.setTab(1);
    // up from the first row: onto the tabs, left and right to change them, down (or OK) back to the cards
    else if (this.bar && (input.hit('left') || input.hit('right'))) this.setTab(input.hit('left') ? -1 : 1);
    // under GEAR there's a second row: what kind of thing
    else if (this.bar && this.tab === 1 && (input.hit('down') || input.hit('a')) && this.chips()[0].n) { this.bar = false; this.kinds = true; sfx.play('move'); }
    else if (this.kinds && (input.hit('left') || input.hit('right'))) this.setKind(input.hit('left') ? -1 : 1);
    else if (this.kinds && input.hit('up')) { this.kinds = false; this.bar = true; sfx.play('move'); }
    else if (this.kinds && (input.hit('down') || input.hit('a'))) { if (L.length) { this.kinds = false; sfx.play('move'); } else sfx.play('bump'); }
    else if (this.bar && (input.hit('down') || input.hit('a'))) { if (L.length) { this.bar = false; sfx.play('move'); } else sfx.play('bump'); }
    else if (this.bar && input.hit('up')) sfx.play('bump');
    else if (input.hit('left')) { if (this.sel > 0) { this.sel--; sfx.play('move'); } else { if (this.tab === 1) this.kinds = true; else this.bar = true; sfx.play('move'); } }
    else if (input.hit('right')) { if (this.sel < L.length - 1) { this.sel++; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('up')) { if (this.sel >= C) this.sel -= C; else if (this.tab === 1) this.kinds = true; else this.bar = true; sfx.play('move'); }
    else if (input.hit('down')) { if (this.sel + C < L.length) { this.sel += C; sfx.play('move'); } else sfx.play('bump'); }
    else if (input.hit('a') && L[this.sel]) { sfx.play('select'); const r = this.res; this.res = null; r(L[this.sel]); }
    else if (input.hit('y') && L[this.sel]) { const e = L[this.sel], why = whyNot(this.g, e); if (why) { sfx.play('bump'); this.g.ui.toast(why); } else if (dropOne(this.g, e)) this.dropT = this.t; }
    else if (input.hit('b') || input.hit('start') || input.hit('inv')) { const r = this.res; this.res = null; r(null); }
    if (!this.list().length && this.tab === 1 && this.kind !== 'all') { this.kind = 'all'; this.kinds = true; }   // you took the last one of its kind
    if (!this.list().length) { this.bar = true; this.kinds = false; } void this.nav;
    this.sel = Math.max(0, Math.min(this.sel, this.list().length - 1));
    const row = Math.floor(this.sel / C); if (row < this.scroll) this.scroll = row; if (row > this.scroll + 2) this.scroll = row - 2;
  }
  render(hi: Hi) {
    const g = this.g, L = this.list(), C = this.tab === 1 ? 4 : 5, cw = 41.6, ch = this.tab === 1 ? 28.8 : 31.4, gap = 2.8, gx = 8, gy = this.tab === 1 ? 37 : 28, ok = pads.used ? 'A' : 'Z', T = this.t;
    if (!g.pause) backdrop(hi);
    // the three lists
    let tx = 8;
    TABS.forEach((t, i) => {
      const w = Hi.width(t, 'xs', 800, 0.04) + 21, on = i === this.tab, n = entries(g, i).length, x = tx;
      hi.vec(c => { slant(c, x, 16, w, 8.6); c.fillStyle = on ? UI_C.accent : ink(0.08); c.fill(); if (on && this.bar) { c.fillStyle = ink(0.6 + 0.4 * Math.sin(T * 5)); c.fillRect(x, 25.4, w - 2.6, 0.8); } });
      hi.text(x + 7, 17.9, t, on ? UI_C.accentDk : ink(0.62), 'xs', 'left', undefined, undefined, 800, 0.04); hi.text(x + w - 5, 17.9, String(n), on ? 'rgba(24,10,2,0.7)' : ink(0.36), 'xs', 'right', undefined, undefined, 700); tx += w + 2.4;
    });
    if (this.tab === 1) { let cx = 8; const C = this.chips(), W = (c: { name: string; n: number }) => Hi.width(c.name, 'xs', 700) + (c.n ? Hi.width(String(c.n), 'xs', 700) + 9 : 6.4) + 1.4, less = Math.max(0, C.reduce((a, c) => a + W(c), 0) - (LW - 14)) / C.length; for (const c of C) {   // a full wardrobe: the chips move together until they fit
      const on = c.k === this.kind, t = c.name, w = W(c) - 1.4 - less, X = cx, pad = 3.4 - less * 0.45;
      hi.vec(q => { slant(q, X, 26.8, w, 7.6, 0.2); q.fillStyle = on ? ink(this.kinds ? 0.92 : 0.26) : ink(c.n ? 0.07 : 0.03); q.fill(); if (on) { q.fillStyle = UI_C.accent; q.fillRect(X, 34.4, w - 1.6, 0.8); } });
      hi.text(X + pad, 28.2, t, on && this.kinds ? '#0d1013' : ink(on ? 1 : c.n ? 0.7 : 0.26), 'xs', 'left', undefined, undefined, on ? 800 : 700); if (c.n) hi.text(X + w - 0.2 - pad, 28.2, String(c.n), on && this.kinds ? 'rgba(13,16,19,0.6)' : ink(0.4), 'xs', 'right', undefined, undefined, 700); cx += w + 1.4; } }
    hi.text(LW - 8, 15.6, `$${g.save.money}`, UI_C.green, 'm', 'right', undefined, undefined, 900);
    if (!L.length) hi.text(LW / 2, 70, this.tab === 0 ? 'Nothing in your pockets. Vending machines and the kiosk sell snacks.' : this.tab === 1 ? 'No gear yet. Win fights, finish jobs, or shop.' : 'Nothing important on you.', ink(0.6), 's', 'center', undefined, LW - 30, 600);
    // the slots: three rows of them, also the empty ones
    const pulse = 0.5 + 0.5 * Math.sin(T * 5), cell = (i: number) => [gx + (i % C) * (cw + gap), gy + (Math.floor(i / C) - this.scroll) * (ch + gap)];
    for (let i = this.scroll * C; i < (this.scroll + 3) * C; i++) {
      const e = L[i], [x, y] = cell(i); if (!e) { hi.vec(c => { cutRect(c, x, y, cw, ch, 4); c.fillStyle = ink(0.022); c.fill(); c.strokeStyle = ink(0.05); c.lineWidth = 0.4; c.stroke(); }); continue; }
      const on = i === this.sel && !this.bar && !this.kinds, en = this.tab === 1 ? enchOf(g.save.party[0], e.id) : null, up = glide('slot' + i, on ? 1 : 0, 18);
      hi.vec(c => {
        cutRect(c, x, y, cw, ch, 4); c.fillStyle = '#161a1f'; c.fill(); const gr = c.createLinearGradient(0, y, 0, y + ch); gr.addColorStop(0, ink(0.075)); gr.addColorStop(1, ink(0.02)); c.fillStyle = gr; c.fill();
        c.save(); c.clip(); const r = c.createRadialGradient(x + cw / 2, y + 12, 0.5, x + cw / 2, y + 12, 17); r.addColorStop(0, e.color); r.addColorStop(1, 'rgba(0,0,0,0)'); c.globalAlpha = 0.17 + 0.14 * up; c.fillStyle = r; c.fillRect(x, y, cw, ch); if (up > 0.02) { c.globalAlpha = up; const q = c.createLinearGradient(0, y + ch, 0, y); q.addColorStop(0, 'rgba(255,122,31,0.42)'); q.addColorStop(1, 'rgba(255,122,31,0.06)'); c.fillStyle = q; c.fillRect(x, y, cw, ch); } c.restore();
        c.fillStyle = ink(0.1); c.fillRect(x, y, cw, 0.35); if (up > 0.02) { c.globalAlpha = up; c.strokeStyle = UI_C.accent; c.lineWidth = 0.8 + 0.3 * pulse; cutRect(c, x, y, cw, ch, 4); c.stroke(); c.globalAlpha = 1; }
        if (en) { c.strokeStyle = EL[en.k].color; c.globalAlpha = 0.65 + 0.35 * pulse; c.lineWidth = 0.8; cutRect(c, x + 0.8, y + 0.8, cw - 1.6, ch - 1.6, 3.4); c.stroke(); c.globalAlpha = 1; }
        c.fillStyle = 'rgba(0,0,0,0.32)'; c.beginPath(); c.ellipse(x + cw / 2, y + 19.6, 7.4 - up, 1.5, 0, 0, 7); c.fill(); drawIcon(c, e.icon, x + cw / 2, y + 12.2 - up * 1.2, 6.6 + up * 0.5, e.color);
      });
      hi.text(x + cw / 2, y + ch - 7.4, e.name, on ? '#ffffff' : ink(0.8), 'xs', 'center', undefined, cw - 5, 700);
      if (en) hi.text(x + cw - 4, y + 2.6, ROMAN[en.n], EL[en.k].color, 'xs', 'right', undefined, undefined, 900);
      if (e.count && e.count > 1) hi.text(x + cw - 3.4, y + 2.4, `x${e.count}`, on ? '#ffffff' : ink(0.72), 'xs', 'right', 'rgba(0,0,0,0.6)', undefined, 800);
      if (e.note) tag(hi, x, y, 'On', { h: 6.4 });
    }
    const rows = Math.ceil(L.length / C), H = 3 * (ch + gap) - gap;
    if (this.tab === 1 && L.length) { const q = L[this.sel]; mannequin(g, hi, LW - 52, gy, 42, H, wornWith(g, !q || q.note === `ON ${g.save.party[0].name}` ? null : q.id)); }
    if (rows > 3) { const y0 = glide('invs', gy + H * this.scroll / rows, 18); hi.vec(c => { c.fillStyle = ink(0.1); c.fillRect(LW - 5.4, gy, 1.2, H); c.fillStyle = UI_C.accent; c.fillRect(LW - 5.4, y0, 1.2, H * 3 / rows); }); }
    // the card of the chosen one
    const e = L[this.sel], py = gy + H + 3;
    if (e) {
      const k = since('inv' + this.tab + e.id, 0.18), en = this.tab === 1 ? enchOf(g.save.party[0], e.id) : null, fx = this.tab === 1 && GEAR[e.id]?.effect ? EFFECTS[GEAR[e.id].effect!] : null, sl = this.tab === 1 ? setLine(g, e.id) : '', X = 36;
      panel(hi, 8, py, LW - 16, LH - 15 - py, { fill: 'rgba(243,238,226,0.05)', glow: UI_C.accent });
      hi.vec(c => { const r = c.createRadialGradient(22, py + 12, 1, 22, py + 12, 15); r.addColorStop(0, e.color); r.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.beginPath(); c.rect(9.2, py, 26, LH - 15 - py); c.clip(); c.globalAlpha = 0.34; c.fillStyle = r; c.fillRect(9, py, 28, 30); c.restore(); drawIcon(c, e.icon, 22, py + 13 + (1 - k) * 2, 8 * (0.85 + 0.15 * k), e.color); });
      hi.text(X, py + 2.6, e.name, UI_C.text, 'n', 'left', undefined, 110, 800); if (en) hi.text(X + Math.min(110, Hi.width(e.name, 'n', 800)) + 5, py + 4, enchName(en), EL[en.k].color, 'xs', 'left', undefined, undefined, 800);
      // what it's worth, a tag for each thing
      if (e.stat) { let x = LW - 13; for (const q of e.stat.split(' · ').reverse()) { const good = /^\+|ATK|DEF|SPD|HEAL|HP/.test(q); x -= tag(hi, x, py + 2.8, q, { align: 'right', bg: good ? 'rgba(169,210,92,0.17)' : ink(0.1), fg: good ? UI_C.green : ink(0.8), h: 7 }) + 1.6; } }
      hi.text(X, py + 11.4, en ? lines(GEAR_[e.id]?.slot || 'acc', en.k, en.n).join('  ·  ') : e.desc, en ? EL[en.k].color : ink(0.68), 's', 'left', undefined, LW - X - 14, 500);
      if (fx) hi.text(X, py + 18.4, `${fx[0]}: ${fx[1]}`, UI_C.accent, 'xs', 'left', undefined, LW - X - 14 - (sl || e.note ? 62 : 0), 700);
      if (e.note || sl) hi.text(LW - 14, py + 18.4, [e.note, sl].filter(Boolean).join('  ·  '), e.note ? UI_C.green : ink(0.55), 'xs', 'right', undefined, 60, 700);
    }
    const L1: [string, string][] = this.bar ? [['\u2190 \u2192', 'Change list'], [ok, 'Into the list']] : this.kinds ? [['\u2190 \u2192', 'Kind of gear'], [ok, 'Into the list']] : e ? [...(e.use ? [[ok, e.use[0] + e.use.slice(1).toLowerCase()] as [string, string]] : []), ...(e.tab !== 2 && !e.note ? [[pads.used ? 'Y' : 'V', 'Drop one'] as [string, string]] : [])] : [];
    foot(hi, [...L1, [pads.used ? 'X' : 'C', 'Next list'], [pads.used ? 'B' : 'X', 'Close']]);
  }
}
void hints; void cap; void capW;
(window as any).__inv = { entries };
