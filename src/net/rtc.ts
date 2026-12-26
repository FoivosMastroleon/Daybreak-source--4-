import { glog } from '../log';
// The free connection: PCs talk directly to each other over WebRTC. No server and no account.
//
// First contact is made with codes sent through any chat: one player makes an invite(), the other answers it with join(), the first
// one takes that answer with accept(). Once somebody is connected to both of the others, those two are connected to each other
// through him automatically; and if a direct line between two people can't be made, he passes their messages on.
// (STUN servers only tell a PC its own public address. No game data goes near them.)
import type { Transport } from './wire';
import { Key, b64, unb64, signedBy } from './key';

export const STUN: RTCIceServer[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
const TAG = 'DAYBREAK-', GATHER = 4000, OPEN_LIMIT = 20000;
interface Line { pc: RTCPeerConnection; sure: RTCDataChannel; fast: RTCDataChannel; id: string; ok: boolean; mine: string; gone?: any; late?: any }
interface Code { k: 'offer' | 'answer'; from: string; name?: string; n: string; sdp: string }

async function squeeze(s: string) { return b64(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); }
async function stretch(s: string) { return new Response(new Blob([unb64(s) as any]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text(); }
export const pack = async (c: Code) => TAG + await squeeze(JSON.stringify(c));
export async function unpack(s: string): Promise<Code> { const t = s.replace(/\s+/g, ''), i = t.indexOf(TAG); if (i < 0) throw new Error('not-a-code'); let c: Code; try { c = JSON.parse(await stretch(t.slice(i + TAG.length))); } catch { throw new Error('broken-code'); } if (!c.sdp || !c.from || !c.n) throw new Error('broken-code'); return c; }
const print = (sdp?: string) => (/a=fingerprint:\S+ (\S+)/.exec(sdp || '') || ['', ''])[1];

export class RtcTransport implements Transport {
  onMessage: Transport['onMessage'] = () => {}; onPeer: Transport['onPeer'] = () => {};
  /** something about a connection attempt worth showing to the player */
  onNote: (id: string, note: 'connected' | 'relayed' | 'failed' | 'wrong-key') => void = () => {};
  private lines = new Map<string, Line>(); private open = new Map<string, Line>(); private knows = new Map<string, string[]>(); private up = new Set<string>(); private dead = false; private tries = new Map<string, number>(); private timer: any;
  constructor(private key: Key, private ice: RTCIceServer[] = STUN) { this.timer = setInterval(() => this.mesh(), 1500); }
  get self() { return this.key.id; }

  // ---------------------------------------------------------------- codes
  /** ms = give up on it if nobody has answered by then */
  async invite(name = '', ms = 0): Promise<string> { const n = b64(crypto.getRandomValues(new Uint8Array(9))), l = this.line(n, ''); if (ms) l.late = setTimeout(() => { if (!l.id) (l as any).end(); }, ms + GATHER); await l.pc.setLocalDescription(); await this.gathered(l.pc); return pack({ k: 'offer', from: this.self, name, n, sdp: l.pc.localDescription!.sdp }); }
  async join(code: string, name = ''): Promise<{ answer: string; host: string; hostName: string }> { const c = await unpack(code); if (c.k !== 'offer') throw new Error('that-is-an-answer'); if (c.from === this.self) throw new Error('your-own-code'); return { answer: await this.answer(c, name), host: c.from, hostName: c.name || '' }; }
  async accept(code: string) { const c = await unpack(code); if (c.k !== 'answer') throw new Error('that-is-an-invite'); const l = this.lines.get(c.n); if (!l || l.pc.signalingState !== 'have-local-offer') throw new Error('old-code'); l.id = c.from; await l.pc.setRemoteDescription({ type: 'answer', sdp: c.sdp }); this.limit(c.n, l); return c.from; }
  private async answer(c: Code, name: string) { const l = this.line(c.n, c.from); await l.pc.setRemoteDescription({ type: 'offer', sdp: c.sdp }); await l.pc.setLocalDescription(); await this.gathered(l.pc); return pack({ k: 'answer', from: this.self, name, n: c.n, sdp: l.pc.localDescription!.sdp }); }
  private gathered(pc: RTCPeerConnection) { return new Promise<void>(res => { if (pc.iceGatheringState === 'complete') return res(); const t = setTimeout(res, GATHER); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } }); }); }

  // ---------------------------------------------------------------- one line to one person
  private line(n: string, id: string): Line {
    const pc = new RTCPeerConnection({ iceServers: this.ice }), l: Line = { pc, id, ok: false, mine: b64(crypto.getRandomValues(new Uint8Array(16))), sure: pc.createDataChannel('sure', { negotiated: true, id: 0 }), fast: pc.createDataChannel('fast', { negotiated: true, id: 1, ordered: false, maxRetransmits: 0 }) };
    this.lines.set(n, l); const end = (why?: 'failed') => { if (this.lines.get(n) !== l) return; this.lines.delete(n); clearTimeout(l.gone); clearTimeout(l.late); if (l.ok && this.open.get(l.id) === l) this.open.delete(l.id); try { pc.close(); } catch { /* closed already */ } if (why && l.id && !l.ok) this.onNote(l.id, why); this.look(); };
    (l as any).end = end; pc.onconnectionstatechange = () => { const s = pc.connectionState; glog(`net: line to ${String(l.id || '?').slice(0, 6)} ${s}`); clearTimeout(l.gone); if (s === 'failed' || s === 'closed') end('failed'); else if (s === 'disconnected') l.gone = setTimeout(() => end('failed'), 4000); };
    l.sure.onclose = () => end('failed'); l.sure.onopen = () => l.sure.send(JSON.stringify({ q: l.mine }));
    l.sure.onmessage = l.fast.onmessage = e => { let m: any; try { m = JSON.parse(e.data); } catch { return; } if (l.ok) this.read(l.id, m); else void this.prove(l, m, end); };
    return l;
  }
  private limit(n: string, l: Line) { clearTimeout(l.late); l.late = setTimeout(() => { if (!l.ok) (l as any).end('failed'); }, OPEN_LIMIT); void n; }
  /** Each side signs the other's random words together with this very connection's two fingerprints, so nobody can sit in the middle. */
  private words(l: Line, who: string, q: string) { return ['daybreak', who, q, ...[print(l.pc.localDescription?.sdp), print(l.pc.remoteDescription?.sdp)].sort()].join('|'); }
  private async prove(l: Line, m: any, end: (why?: 'failed') => void) {
    if (typeof m.q === 'string') { l.sure.send(JSON.stringify({ p: b64(this.key.pub), s: await this.key.sign(this.words(l, this.self, m.q)) })); return; }
    if (typeof m.p !== 'string') { (l as any).early = [...((l as any).early || []), m].slice(-50); return; }   // they finished checking me before I finished checking them
    if (!await signedBy(l.id, m.p, this.words(l, l.id, l.mine), m.s)) { this.onNote(l.id, 'wrong-key'); end(); return; }
    if (this.dead) return; clearTimeout(l.late); const old = this.open.get(l.id); l.ok = true; this.open.set(l.id, l); this.tries.delete(l.id); if (old && old !== l) (old as any).end(); this.onNote(l.id, 'connected'); this.look(); for (const x of (l as any).early || []) this.read(l.id, x);
  }

  // ---------------------------------------------------------------- three people: everybody to everybody
  private read(from: string, m: any) {
    if (m.k) { this.knows.set(from, Array.isArray(m.k) ? m.k.filter((x: any) => typeof x === 'string').slice(0, 8) : []); this.look(false); return; }
    if (m.via) { if (m.via === this.self) { if (typeof m.from === 'string' && m.from !== this.self) this.got(m.from, m); } else if (this.open.has(m.via)) this.out(m.via, { via: m.via, from, d: m.d, c: m.c }, !m.f); return; }
    this.got(from, m);
  }
  private got(from: string, m: any) { if (m.c) { void this.signal(from, m.c); return; } if (this.up.has(from)) this.onMessage(from, m.d); else if (this.reach(from)) { this.look(false); this.onMessage(from, m.d); } }
  private out(id: string, m: any, sure: boolean) { const l = this.open.get(id); if (!l) return false; const ch = sure ? l.sure : l.fast; if (ch.readyState !== 'open') return false; if (!sure && ch.bufferedAmount > 60000) return false; try { ch.send(JSON.stringify(m)); return true; } catch { return false; } }
  /** who can pass something on to this person */
  private through(id: string) { for (const [k, l] of this.knows) if (l.includes(id) && this.open.has(k)) return k; return null; }
  private reach(id: string) { return this.open.has(id) || !!this.through(id); }
  /** tell the game who came and who went, and tell the others whom I can reach */
  private look(tell = true) {
    if (this.dead) return; for (const k of [...this.knows.keys()]) if (!this.open.has(k)) this.knows.delete(k); if (tell) for (const id of this.open.keys()) this.out(id, { k: [...this.open.keys()].filter(x => x !== id) }, true);
    const now = new Set([...this.open.keys(), ...[...this.knows.values()].flat()].filter(id => id !== this.self && this.reach(id)));
    for (const id of [...this.up]) if (!now.has(id)) { this.up.delete(id); this.onPeer(id, false); } for (const id of now) if (!this.up.has(id)) { this.up.add(id); if (!this.open.has(id)) this.onNote(id, 'relayed'); this.onPeer(id, true); }
  }
  /** try for a direct line to everybody I only reach through somebody else; the smaller id calls */
  private mesh() { if (this.dead) return; for (const id of this.up) if (!this.open.has(id) && this.self < id && Date.now() - (this.tries.get(id) || 0) > 25000 && this.through(id)) { this.tries.set(id, Date.now()); void this.invite().then(c => this.pass(id, c)); } }
  private pass(id: string, c: string) { const k = this.through(id); if (k) this.out(k, { via: id, c }, true); }
  private async signal(from: string, code: string) { try { const c = await unpack(code); if (c.from !== from) return; if (c.k === 'offer') { if (!this.open.has(from)) this.pass(from, await this.answer(c, '')); } else await this.accept(code); } catch { /* the next try will do */ } }

  send(to: string, d: any, sure: boolean) { if (this.dead) return; if (this.open.has(to)) { this.out(to, { d }, sure); return; } const k = this.through(to); if (k) this.out(k, { via: to, d, f: sure ? undefined : 1 }, sure); }
  peers() { return [...this.up]; }
  /** direct, through somebody, or not at all */
  how(id: string): 'direct' | 'relayed' | null { return this.open.has(id) ? 'direct' : this.through(id) ? 'relayed' : null; }
  close() { if (this.dead) return; this.dead = true; clearInterval(this.timer); for (const l of [...this.lines.values()]) { clearTimeout(l.gone); clearTimeout(l.late); try { l.pc.close(); } catch { /* closed already */ } } this.lines.clear(); this.open.clear(); }
}
