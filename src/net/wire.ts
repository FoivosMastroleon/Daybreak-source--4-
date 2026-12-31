// What the session needs from a network, whichever one it is: Steam sockets, WebRTC, or two windows on one PC.
// `from` must be an identity the transport itself vouches for (a Steam ID, a signed key), never something a message claims.
export interface Transport {
  readonly self: string;
  /** reliable = arrives, in order; otherwise it may be lost or late (positions, snapshots) */
  send(to: string, data: any, reliable: boolean): void;
  onMessage: (from: string, data: any) => void;
  onPeer: (id: string, up: boolean) => void;
  peers(): string[];
  /** is there a line of our own, or does somebody in between pass it on? (not every network knows) */
  how?(id: string): 'direct' | 'relayed' | null;
  close(): void;
}

/** Windows of the same browser on the same PC, to try co-op without a network. Not for real play. */
export class TabTransport implements Transport {
  onMessage: Transport['onMessage'] = () => {}; onPeer: Transport['onPeer'] = () => {};
  private ch: BroadcastChannel; private seen = new Map<string, number>(); private timer: any;
  constructor(room: string, public readonly self: string) {
    this.ch = new BroadcastChannel('daybreak-' + room);
    this.ch.onmessage = e => { const m = e.data; if (!m || m.from === this.self || (m.to && m.to !== this.self)) return; const fresh = !this.seen.has(m.from); if (m.bye) { if (!fresh) { this.seen.delete(m.from); this.onPeer(m.from, false); } return; } this.seen.set(m.from, Date.now()); if (fresh) { this.beat(); this.onPeer(m.from, true); } if (m.data !== undefined) this.onMessage(m.from, m.data); };
    this.timer = setInterval(() => { this.beat(); for (const [id, t] of this.seen) if (Date.now() - t > 4000) { this.seen.delete(id); this.onPeer(id, false); } }, 1000); this.beat();
  }
  private beat() { this.ch.postMessage({ from: this.self }); }
  send(to: string, data: any) { this.ch.postMessage({ from: this.self, to, data }); }
  peers() { return [...this.seen.keys()]; }
  close() { clearInterval(this.timer); this.ch.postMessage({ from: this.self, bye: true }); this.ch.close(); }
}
