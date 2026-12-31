// @ts-nocheck
// Things on the ground (drops.ts): a small bag, with a slow orange marker over it so it can be found.
import * as THREE from 'three';
import { S_P } from './props';
import { dropsOf } from '../drops';
import { shared } from './shared';

let G = null;
function parts() {
  if (G) return G;
  return G = shared({ bag: new THREE.BoxGeometry(0.34, 0.24, 0.26), fold: new THREE.BoxGeometry(0.36, 0.05, 0.28), gem: new THREE.OctahedronGeometry(0.11, 0),
    paper: new THREE.MeshStandardMaterial({ color: '#c8a070', roughness: 0.9 }), cloth: new THREE.MeshStandardMaterial({ color: '#3a86c8', roughness: 0.8 }),
    mark: new THREE.MeshStandardMaterial({ color: '#ff7a1f', emissive: '#ff7a1f', emissiveIntensity: 0.9, roughness: 0.4 }) });
}
/** once a frame */
export function drawDrops(r, game, dt) {
  const seen = r.dropSeen || (r.dropSeen = new Map()), map = game.save && game.save.map, at = m => m === map ? [0, 0] : (q => q ? [q.X, q.Y] : null)(r.nb.find(n => n.n.id === m)), L = game.scene === 'title' || !game.world ? [] : dropsOf(game).filter(d => at(d.m)), here = new Set(L.map(d => d.id));
  for (const [id, m] of seen) if (!here.has(id)) { m.parent?.remove(m); seen.delete(id); }
  const P = parts(), t = performance.now() / 1000;
  for (const d of L) {
    let m = seen.get(d.id);
    if (!m) { m = new THREE.Group(); const b = new THREE.Mesh(P.bag, d.k === 'g' ? P.cloth : P.paper); b.position.y = 0.12; b.castShadow = b.receiveShadow = true; const f = new THREE.Mesh(P.fold, d.k === 'g' ? P.cloth : P.paper); f.position.y = 0.26; f.rotation.x = 0.25; const gm = new THREE.Mesh(P.gem, P.mark); gm.name = 'gem'; m.add(b, f, gm); m.rotation.y = (d.x * 7 + d.y * 3) % 6.28; r.scene.add(m); seen.set(d.id, m); }
    const [X, Y] = at(d.m), x = (d.x + X) * S_P, z = (d.y + Y) * S_P, e = r.w3 ? r.w3.el(x, z) : 0; m.position.set(x, e, z); m.visible = game.scene === 'world';
    const gm = m.getObjectByName('gem'); gm.position.y = 0.62 + Math.sin(t * 2.2 + d.x) * 0.06; gm.rotation.y = t * 1.6 - m.rotation.y;
  }
}
