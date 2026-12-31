// @ts-nocheck
// The loose chairs in 3D: standing at their tables, lying on their side, or up over somebody's head.
import * as THREE from 'three';
import { S_P } from './props';

const geo = {};
const G = (k, f) => geo[k] || (geo[k] = f());
const mats = new Map();
const mat = (c, m = 0) => { const k = c + m; if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: m ? 0.35 : 0.6, metalness: m })); return mats.get(k); };
/** one chair: the seat at 0.46, four legs, a curved back. Faces +z, like the ones in the table models */
export function chairMesh(color, steel, scale = 1) {
  const g = new THREE.Group(), c = mat(color), l = steel ? mat('#9aa0a8', 0.8) : c;
  const seat = new THREE.Mesh(G('seat', () => new THREE.CylinderGeometry(0.2, 0.19, 0.04, 18)), c); seat.position.y = 0.46; g.add(seat); if (!steel) { const cu = new THREE.Mesh(G('cush', () => { const q = new THREE.SphereGeometry(0.19, 20, 10); q.scale(1, 0.2, 1); return q; }), mat('#a8402f')); cu.position.y = 0.49; g.add(cu); }
  for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { const q = new THREE.Mesh(G('leg', () => new THREE.CylinderGeometry(0.014, 0.017, 0.46, 6)), l); q.position.set(x, 0.23, z); q.rotation.set(z * 0.5, 0, -x * 0.5); g.add(q); }
  const back = new THREE.Mesh(G('back', () => new THREE.BoxGeometry(0.36, 0.16, 0.025)), c); back.position.set(0, 0.84, -0.21); back.rotation.x = -0.12; g.add(back);
  for (const s of [-1, 1]) { const p = new THREE.Mesh(G('post', () => new THREE.CylinderGeometry(0.012, 0.012, 0.42, 6)), l); p.position.set(s * 0.16, 0.66, -0.19); p.rotation.x = -0.12; g.add(p); }
  for (const m of g.children) { m.castShadow = true; m.receiveShadow = true; }
  g.scale.setScalar(scale); return g;
}
/** once a frame */
export function drawLoose(r, game, dt) {
  const w = game.world, seen = r.looseSeen || (r.looseSeen = new Map()), all = w ? [[w, 0, 0], ...r.nb.map(n => [n.n.w, n.X, n.Y])] : [], on = new Set();
  for (const [q] of all) for (const c of q.loose || []) if (!c.gone) on.add(c.id);
  for (const [id, m] of seen) if (!on.has(id)) { m.parent?.remove(m); seen.delete(id); }
  if (game.scene === 'title') return;
  for (const [q, X, Y] of all) for (const c of q.loose || []) {
    if (c.gone) continue; let m = seen.get(c.id);
    if (!m) { m = chairMesh(c.color, c.steel); m.k = 0; r.scene.add(m); seen.set(c.id, m); }
    const holder = c.held, hin = holder && !holder.ctl && !holder.remote ? r.insts.get(holder) : null;
    if (holder && !hin) { m.visible = false; continue; }   // in a fighter's hand (drawn as his weapon), or somewhere else
    if (hin) {   // over his head, upside down, legs up (you, or a friend)
      const e = holder, pin = hin; m.visible = game.scene === 'world' && !e.hidden;
      const y = pin.k.root.position.y, a = pin.yaw, sw = e.punchT > 0 ? Math.sin(Math.min(1, 1 - e.punchT / (e.punchD || 0.4)) * Math.PI) : 0;
      m.position.set(pin.x - Math.sin(a) * (0.1 + 0.55 * sw), y + 2.2 - 0.95 * sw, pin.z - Math.cos(a) * (0.1 + 0.55 * sw)); m.rotation.set(Math.PI - 1.2 * sw, a, 0, 'YXZ'); m.k = 0; continue;
    }
    m.visible = true; m.k += ((c.tip ? 1 : 0) - m.k) * Math.min(1, dt * 12);
    const x = (c.x + X) * S_P, z = (c.y + Y) * S_P, e = r.w3 ? r.w3.el(x, z) : 0, k = m.k;
    m.position.set(x, e + 0.2 * k, z);
    // falling over: turn to face where it falls, then tip about the base
    m.rotation.set(k * Math.PI / 2, c.tip ? -c.tipA + Math.PI / 2 : c.ang, 0, 'YXZ');
  }
}
