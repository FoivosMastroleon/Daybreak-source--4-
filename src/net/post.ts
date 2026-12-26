// The meeting point: how two PCs that know the same secret find each other without sending codes around.
//
// It uses free public message brokers (MQTT over a secure WebSocket). Several at once, from different people, because any of them can be
// down. Nothing of the game goes through them: only "I'm here" and the two short messages that open a direct line, and those are
// encrypted with a key made from the secret. Who reads along sees a random name and random bytes. And whoever answers still has to
// prove his identity on the direct line (rtc.ts).
import { b64 } from './key';

export const POINTS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt', 'wss://mqtt.eclipseprojects.io:443/mqtt'];
/** tests bring their own */
const points = (): string[] => (window as any).__post || POINTS;
const enc = new TextEncoder(), dec = new TextDecoder(), ALIVE = 40;

const str = (s: string) => { const b = enc.encode(s); return [b.length >> 8, b.length & 255, ...b]; };
function packet(type: number, body: number[] | Uint8Array) { const n: number[] = []; let l = body.length; do { let d = l % 128; l = Math.floor(l / 128); if (l) d |= 128; n.push(d); } while (l); const o = new Uint8Array(1 + n.length + body.length); o[0] = type; o.set(n, 1); o.set(body, 1 + n.length); return o; }

/** one broker. MQTT 3.1.1, only what's needed: connect, subscribe, publish, ping */
class Broker {
  up = false; tried = false; private ws: WebSocket | null = null; private buf = new Uint8Array(0); private wait = 2000; private timer: any; private ping: any; private dead = false;
  constructor(private url: string, private topic: string, private got: (d: Uint8Array) => void, private look: () => void) { this.open(); }
  private open() {
    if (this.dead) return; let ws: WebSocket; try { ws = new WebSocket(this.url, 'mqtt'); } catch { this.tried = true; this.look(); return; } this.ws = ws; ws.binaryType = 'arraybuffer'; this.buf = new Uint8Array(0);
    const slow = setTimeout(() => { if (!this.up) try { ws.close(); } catch { /* never opened */ } }, 9000);
    ws.onopen = () => ws.send(packet(0x10, [...str('MQTT'), 4, 2, 0, ALIVE, ...str('db' + b64(crypto.getRandomValues(new Uint8Array(12))))]));
    ws.onmessage = e => { const a = new Uint8Array(e.data as ArrayBuffer), b = new Uint8Array(this.buf.length + a.length); b.set(this.buf); b.set(a, this.buf.length); this.buf = b; this.read(); };
    ws.onclose = () => { clearTimeout(slow); clearInterval(this.ping); if (this.ws !== ws) return; this.up = false; this.tried = true; this.look(); if (!this.dead) { this.timer = setTimeout(() => this.open(), this.wait); this.wait = Math.min(30000, this.wait * 2); } };
  }
  private read() {
    for (;;) {
      const b = this.buf; if (b.length < 2) return; let n = 0, m = 1, i = 1; for (;;) { if (i >= b.length) return; const d = b[i++]; n += (d & 127) * m; m *= 128; if (!(d & 128)) break; if (i > 4) { this.ws?.close(); return; } }
      if (n > 65536) { this.ws?.close(); return; } if (b.length < i + n) return; const body = b.slice(i, i + n), t = b[0] >> 4; this.buf = b.slice(i + n);
      if (t === 2) { if (body[1] !== 0) { this.ws?.close(); return; } this.send(packet(0x82, [0, 1, ...str(this.topic), 0])); this.ping = setInterval(() => this.send(packet(0xc0, [])), ALIVE * 500); }
      else if (t === 9) { this.up = this.tried = true; this.wait = 2000; this.look(); }
      else if (t === 3) { const l = body[0] * 256 + body[1], q = (b[0] >> 1) & 3; if (dec.decode(body.slice(2, 2 + l)) === this.topic) this.got(body.slice(2 + l + (q ? 2 : 0))); }
    }
  }
  private send(p: Uint8Array) { if (this.ws?.readyState === 1) this.ws.send(p as any); }
  publish(d: Uint8Array) { if (this.up) this.send(packet(0x30, new Uint8Array([...str(this.topic), ...d]))); }
  close() { this.dead = true; clearTimeout(this.timer); clearInterval(this.ping); try { this.send(packet(0xe0, [])); this.ws?.close(); } catch { /* closed already */ } }
}

/** everybody who knows the secret hears everybody else */
export class Post {
  private L: Broker[] = []; private key: CryptoKey | null = null; private seen = new Set<string>(); private dead = false; onMessage: (m: any) => void = () => {}; onLook: () => void = () => {};
  constructor(secret: string) { void this.begin(secret); }
  private async begin(secret: string) {
    const k = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']), bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode('daybreak meeting point'), iterations: 200000 }, k, 384));
    this.key = await crypto.subtle.importKey('raw', bits.slice(0, 32), 'AES-GCM', false, ['encrypt', 'decrypt']); if (this.dead) return; const topic = 'daybreak/' + b64(bits.slice(32)); this.L = points().map(u => new Broker(u, topic, d => void this.got(d), () => this.onLook())); if (!this.L.length) this.onLook();
  }
  /** is any of them reachable? null = still trying */
  get state(): boolean | null { return this.L.some(b => b.up) ? true : this.key && this.L.every(b => b.tried) ? false : null; }
  async send(m: any) { if (!this.key || this.dead) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, enc.encode(JSON.stringify({ ...m, i: b64(crypto.getRandomValues(new Uint8Array(9))) })))), d = new Uint8Array(12 + c.length); d.set(iv); d.set(c, 12); for (const b of this.L) b.publish(d); }
  private async got(d: Uint8Array) {
    if (this.dead || d.length < 30 || d.length > 20000) return; let m: any; try { m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: d.slice(0, 12) }, this.key!, d.slice(12)))); } catch { return; }   // not one of ours
    if (typeof m?.i !== 'string' || this.seen.has(m.i)) return; this.seen.add(m.i); if (this.seen.size > 400) this.seen = new Set([...this.seen].slice(-200)); this.onMessage(m);   // the same message comes in through every broker
  }
  close() { this.dead = true; for (const b of this.L) b.close(); this.L = []; }
}
