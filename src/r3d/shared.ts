// Things built once and used by many (cached geometries and materials): freeing one map or one character must leave them alone.
// (A set, not a mark on the object: a clone would copy the mark.)
export const SHARED = new WeakSet<object>();
export function shared<T>(o: T): T { const q = o as any; if (q && typeof q === 'object') { if (q.isBufferGeometry || q.isMaterial || q.isTexture) SHARED.add(q); else if (Array.isArray(q)) for (const x of q) shared(x); else if (q.isObject3D) q.traverse((c: any) => { if (c.geometry) SHARED.add(c.geometry); for (const m of [].concat(c.material || [])) if (m) SHARED.add(m); }); } return o; }
