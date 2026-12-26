// Who you are, without accounts: a secret key made once on this PC. Your id is the fingerprint of its public half, so nobody
// can say they're you. Losing the key means losing your seat in the campaign: keep a copy of keyFile().
const enc = new TextEncoder(), EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
export const b64 = (a: ArrayBuffer | Uint8Array) => { let s = ''; for (const b of a instanceof Uint8Array ? a : new Uint8Array(a)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
export async function idOf(pub: Uint8Array) { return b64(await crypto.subtle.digest('SHA-256', pub as any)).slice(0, 22); }
export class Key {
  private constructor(public id: string, public pub: Uint8Array, private secret: CryptoKey, private jwk: JsonWebKey) {}
  static async make() { const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); return Key.from(JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey))); }
  static async from(file: string) {
    const jwk = JSON.parse(file) as JsonWebKey, secret = await crypto.subtle.importKey('jwk', jwk, EC, true, ['sign']), open = await crypto.subtle.importKey('jwk', { kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y }, EC, true, ['verify']);
    const pub = new Uint8Array(await crypto.subtle.exportKey('raw', open)); return new Key(await idOf(pub), pub, secret, jwk);
  }
  keyFile() { return JSON.stringify(this.jwk); }
  async sign(text: string) { return b64(await crypto.subtle.sign(SIG, this.secret, enc.encode(text))); }
}
/** did the owner of `id` sign this? */
export async function signedBy(id: string, pub: string, text: string, sig: string) {
  try { const p = unb64(pub); if (await idOf(p) !== id) return false; return await crypto.subtle.verify(SIG, await crypto.subtle.importKey('raw', p as any, EC, false, ['verify']), unb64(sig) as any, enc.encode(text)); } catch { return false; }
}
