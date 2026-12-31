import test from 'node:test';
import assert from 'node:assert/strict';
import { Hub, Node, rng } from './sim';
import { found, newer, copy, fromFlat, Campaign } from '../src/net/campaign';
import { flat } from './campaign.test';

const make = (n: number, seed = 1) => { const hub = new Hub(rng(seed)), ids = ['ann', 'bob', 'cat'].slice(0, n), camp = found('k', ids.map(id => ({ id, name: id })), flat, 7), N = ids.map(id => new Node(hub, id)); return { hub, camp, N, ids, byId: Object.fromEntries(N.map(x => [x.id, x])) as Record<string, Node> }; };
const host = (N: Node[]) => N.filter(n => n.on && n.s!.isHost && n.s!.playable);
const states = (N: Node[]) => N.filter(n => n.on).map(n => JSON.stringify(n.s!.camp));

test('one alone waits; two play; saves are the same on both disks', () => {
  const { hub, camp, N } = make(2); N[0].start(camp); hub.run(30); assert.equal(N[0].s!.playable, false); assert.deepEqual(N[0].s!.missing().map(f => f.id), ['bob']);
  N[1].start(camp); hub.run(6); assert.equal(host(N).length, 1); assert.ok(N[1].s!.playable && N[0].s!.playable);
  const h = host(N)[0]; h.s!.camp.players.bob.money = 77; h.s!.camp.shared.flags.ch1Done = true; h.s!.commit(); hub.run(2); assert.deepEqual(h.s!.done, h.s!.head); assert.equal(new Set(states(N)).size, 1);
  for (const n of N) assert.equal(n.store('k').load()!.camp.players.bob.money, 77);
});
test('two founders: if one leaves the world stops, and either can host next time', () => {
  const { hub, camp, N } = make(2); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0], g = N.find(n => n !== h)!; h.s!.camp.players.ann.money = 500; h.s!.commit(); hub.run(1); h.stop(); hub.run(7); assert.equal(g.s!.playable, false);
  hub.run(60); assert.equal(g.s!.isHost, false); h.start(); hub.run(8); assert.equal(host(N).length, 1); assert.equal(g.s!.camp.players.ann.money, 500); assert.ok(g.s!.playable);
});
test('three founders: the host disappears, one of the others takes over, and the old host comes back as a guest', () => {
  const { hub, camp, N } = make(3); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0]; h.s!.camp.players.cat.bag.lsd = 4; h.s!.camp.shared.flags.gunDone = true; h.s!.commit(); hub.run(1); const t0 = hub.now; h.stop(); let took = 0; hub.run(20, () => { if (!took && host(N).length) took = hub.now - t0; });
  assert.ok(took > 0 && took < 9, 'took ' + took); const h2 = host(N)[0]; assert.notEqual(h2, h); assert.equal(h2.s!.camp.players.cat.bag.lsd, 4); assert.equal(h2.s!.camp.shared.flags.gunDone, true);
  h2.s!.camp.players.ann.money = 1; h2.s!.commit(); hub.run(2); h.start(); hub.run(5); assert.deepEqual(host(N), [h2]); assert.equal(h.s!.role, 'guest'); assert.equal(new Set(states(N)).size, 1);
});
test('what only the lost host had is dropped, for everybody', () => {
  const { hub, camp, N } = make(3); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0]; for (const o of N) if (o !== h) hub.setCut(h.id, o.id, true); h.s!.camp.shared.flags.ghost = 1; h.s!.commit(); assert.ok(newer(h.s!.head, h.s!.done) > 0); hub.run(20); assert.equal(h.s!.playable, false); assert.notEqual(host(N)[0], h);
  for (const o of N) if (o !== h) hub.setCut(h.id, o.id, false); hub.run(8); assert.equal(h.s!.camp.shared.flags.ghost, undefined); assert.equal(new Set(states(N)).size, 1); assert.equal(host(N).length, 1);
});
test('strangers get nothing, whatever they send', () => {
  const { hub, camp, N } = make(2); N.forEach(n => n.start(camp)); hub.run(6); const fake: Campaign = found('k', [{ id: 'zed', name: 'Z' }, { id: 'ann', name: 'ann' }], flat, 7), z = new Node(hub, 'zed'); hub.watch = true; z.start(fake); hub.run(3);
  for (const m of [{ t: 'hi', proto: 1, build: '5.5', camp: 'k', founders: '["ann","bob"]', created: 7, head: { term: 99, rev: 99 } }, { t: 'ask', term: 999, head: { term: 999, rev: 9 } }, { t: 'all', term: 999, camp: fake }, { t: 'lost', head: { term: 0, rev: 0 } }, { t: 'app', d: 1 }]) for (const n of N) z.wire!.send(n.id, m, true);
  hub.run(5); const got = hub.sent.filter(x => x.to === 'zed'); assert.ok(got.length > 0); assert.ok(got.every(x => x.m.t === 'no'), JSON.stringify(got.find(x => x.m.t !== 'no'))); assert.equal(host(N).length, 1); assert.ok(host(N)[0].s!.camp.term < 50); assert.equal(N[0].s!.refused.get('zed'), 'not-a-founder');
  assert.throws(() => new Node(hub, 'zed2').start(camp));
});
test('another game version and another campaign are refused, with the reason', () => {
  const a = make(2); a.N[1].build = '9.9'; a.N.forEach(n => n.start(a.camp)); a.hub.run(20); assert.equal(host(a.N).length, 0); assert.equal(a.N[0].s!.refused.get('bob'), 'other-version'); assert.equal(a.N[1].s!.refused.get('ann'), 'other-version');
  const b = make(2), other = found('k2', b.camp.founders, flat, 8); b.N[0].start(b.camp); b.N[1].start(other); b.hub.run(20); assert.equal(host(b.N).length, 0); assert.equal(b.N[0].s!.refused.get('bob'), 'other-campaign');
});
/** everybody's line, one way each: what he sends goes like this */
const lines = (hub: Hub, L: Record<string, [lag: number, jit: number, loss: number]>) => { for (const a in L) for (const b in L) if (a !== b) hub.line.set(a + '>' + b, { lag: L[a][0], jit: L[a][1], loss: L[a][2] }); };
const GOOD: [number, number, number] = [0.015, 0.004, 0], SHAKY: [number, number, number] = [0.05, 0.12, 0.08];
test('the best connection hosts, whoever that is', () => {
  for (let seed = 1; seed <= 12; seed++) for (const n of [2, 3]) for (let k = 0; k < n; k++) { const { hub, camp, N, ids } = make(n, seed); lines(hub, Object.fromEntries(ids.map((id, i) => [id, i === k ? GOOD : SHAKY]))); N.forEach(q => q.start(camp)); hub.run(9); assert.deepEqual(host(N).map(q => q.id), [ids[k]], `${n} players, seed ${seed}, best ${ids[k]}: ${N[0].s!.lines.text(ids, q => q, hub.now)}`); assert.ok(N.every(q => q.s!.hostId === ids[k])); assert.ok(N.every(q => q.s!.camp.term <= 2)); }
});
test('about equal lines: no argument, there is a host within five seconds, and he stays', () => {
  for (let seed = 1; seed <= 60; seed++) for (const n of [2, 3]) { const { hub, camp, N } = make(n, seed); N.forEach(q => q.start(camp)); hub.run(5.5); const h = host(N); assert.equal(h.length, 1, `seed ${seed}, ${n} players`); assert.equal(h[0].s!.camp.term, 1, `seed ${seed}, ${n}: asked more than once`); hub.run(60); assert.deepEqual(host(N).map(q => q.id), [h[0].id]); }
});
test('one friend with a terrible line does not blur the other two', () => {
  let n = 0; for (let seed = 1; seed <= 100; seed++) { const { hub, camp, N } = make(3, seed); lines(hub, { ann: [0.08, 0.19, 0.1], bob: [0.035, 0.025, 0.01], cat: [0.001, 0.002, 0] }); N.forEach(q => q.start(camp)); hub.run(9); if (host(N)[0]?.id === 'cat') n++; } assert.ok(n >= 98, `cat hosts ${n} of 100`);
});
test('two who only reach each other through the one with the terrible line: that is not their fault', () => {
  for (const until of [104, 1e9]) { let n = 0; for (let seed = 1; seed <= 60; seed++) { const { hub, camp, N } = make(3, seed); hub.way = { a: 'bob', b: 'cat', over: 'ann', until }; lines(hub, { ann: [0.08, 0.19, 0.1], bob: [0.035, 0.025, 0.01], cat: [0.001, 0.002, 0] }); N.forEach(q => q.start(camp)); hub.run(until > 1e6 ? 16 : 9); const h = host(N); assert.equal(h.length, 1, `seed ${seed}, until ${until}`); if (h[0].id === 'cat') n++; } if (until < 1e6) assert.ok(n >= 58, `cat hosts ${n} of 60`); }
});
test('a short but uneven line loses against a longer steady one', () => {
  const { hub, camp, N } = make(3, 5); lines(hub, { ann: [0.005, 0.09, 0.04], bob: [0.05, 0.004, 0], cat: [0.03, 0.12, 0.05] }); N.forEach(q => q.start(camp)); hub.run(9); assert.deepEqual(host(N).map(q => q.id), ['bob']);
});
test('the newest save wins first, then the hosting goes to the best line', () => {
  const { hub, camp, N } = make(2, 3); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0], g = N.find(n => n !== h)!; g.stop(); h.s!.camp.players.ann.money = 321; h.s!.commit(); h.stop(); hub.run(5); lines(hub, { [h.id]: SHAKY, [g.id]: GOOD }); N.forEach(n => n.start()); hub.run(15); assert.deepEqual(host(N).map(q => q.id), [g.id]); assert.equal(g.s!.camp.players.ann.money, 321); assert.equal(new Set(states(N)).size, 1);
});
test('a host whose line goes bad hands over once, at a good moment, and equal lines never swap', () => {
  const { hub, camp, N, byId } = make(3, 9); lines(hub, { ann: GOOD, bob: GOOD, cat: SHAKY }); N.forEach(n => n.start(camp)); hub.run(8); const h = host(N)[0], o = byId[h.id === 'ann' ? 'bob' : 'ann']; const t = h.s!.camp.term; hub.run(200); assert.deepEqual(host(N), [h]); assert.equal(h.s!.camp.term, t);
  let may = false; for (const n of N) n.s!.mayMove = () => may; lines(hub, { [h.id]: SHAKY, [o.id]: GOOD, cat: SHAKY }); hub.run(40); assert.deepEqual(host(N), [h]); may = true; h.s!.camp.shared.flags.kept = 1; hub.run(20); assert.deepEqual(host(N), [o]); assert.equal(o.s!.camp.shared.flags.kept, 1); const t2 = o.s!.camp.term; hub.run(200); assert.deepEqual(host(N), [o]); assert.equal(o.s!.camp.term, t2);
});
test('the host is gone: the better of the two that are left takes over', () => {
  for (const best of ['bob', 'cat']) { const { hub, camp, N, byId } = make(3, 4), MID: [number, number, number] = [0.05, 0.02, 0.01]; lines(hub, { ann: [0.005, 0, 0], bob: best === 'bob' ? MID : SHAKY, cat: best === 'cat' ? MID : SHAKY }); N.forEach(n => n.start(camp)); hub.run(8); assert.deepEqual(host(N).map(q => q.id), ['ann']); byId.ann.stop(); hub.run(14); assert.deepEqual(host(N).map(q => q.id), [best]); }
});
test('handing the hosting over on purpose', () => {
  const { hub, camp, N } = make(3); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0], to = N.find(n => n !== h)!; h.s!.camp.players.cat.money = 321; assert.ok(h.s!.handOver(to.id)); hub.run(3); assert.deepEqual(host(N), [to]); assert.equal(to.s!.camp.players.cat.money, 321); assert.equal(h.s!.role, 'guest');
});
test('a half-written save falls back to the one before it', () => {
  const { hub, camp, N } = make(2); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0]; for (let i = 0; i < 5; i++) { h.s!.camp.players.ann.money = i; h.s!.commit(); hub.run(0.3); }
  const k = [...h.disk.keys()].sort((a, b) => JSON.parse(h.disk.get(b)!.split(/:(.*)/s)[1]).n - JSON.parse(h.disk.get(a)!.split(/:(.*)/s)[1]).n)[0]; h.disk.set(k, h.disk.get(k)!.slice(0, 200)); const c = h.store('k').load()!; assert.ok(c); assert.ok(c.camp.players.ann.money >= 3);
});
test('a full disk never confirms a save', () => {
  const { hub, camp, N } = make(2); N.forEach(n => n.start(camp)); hub.run(6); const h = host(N)[0], g = N.find(n => n !== h)!; g.full = true; h.s!.camp.players.ann.money = 9999; h.s!.commit(); hub.run(3); assert.ok(newer(h.s!.head, h.s!.done) > 0, 'confirmed a save the other PC does not have'); g.full = false; hub.run(5); h.s!.camp.players.ann.money = 1; h.s!.commit(); hub.run(3); assert.deepEqual(h.s!.done, h.s!.head);
});

// ---------------------------------------------------------------- anything can happen
function storm(seed: number, n: number) {
  const r = rng(seed), { hub, camp, N } = make(n, seed ^ 0x55); hub.loss = r() * 0.4; hub.lag = 0.02 + r() * 0.3; const hostOf = new Map<number, string>(), safe = new Map<string, { term: number; rev: number }>(), made: { k: string; by: string; term: number; rev: number }[] = []; let k = 0, both = 0, hosts = 0, changes = 0; const seenTerm = new Map<string, number>();
  N.forEach(x => x.start(camp));
  const check = () => {
    const H = N.filter(x => x.on && x.s!.isHost); if (H.filter(x => x.s!.playable).length > 1) both += 0.1;
    for (const x of H) { const t = x.s!.camp.term, was = hostOf.get(t); if (was && was !== x.id) throw new Error(`seed ${seed}: two hosts in term ${t}`); hostOf.set(t, x.id);
      if (seenTerm.get(x.id + x.gen) !== t) { seenTerm.set(x.id + x.gen, t); hosts++; for (const [key] of safe) if (x.s!.camp.shared.flags[key] === undefined) throw new Error(`seed ${seed}: ${x.id} hosts term ${t} without the confirmed ${key}`); }
      for (const m of made) if (!safe.has(m.k) && m.term === t && m.by === x.id && newer(x.s!.done, m) >= 0) safe.set(m.k, m); }
    for (const x of N) if (x.on && x.s!.playable && x.s!.online().length < 2 && x.s!.isHost) throw new Error(`seed ${seed}: playing alone`);
    for (const x of H) if (x.s!.playable && r() < 0.15) { const key = 'k' + k++; x.s!.camp.shared.flags[key] = 1; x.s!.camp.players[x.id].money++; if (x.s!.commit()) { made.push({ k: key, by: x.id, term: x.s!.camp.term, rev: x.s!.camp.rev }); changes++; } }
  };
  for (let i = 0; i < 40; i++) {
    const e = r(), x = N[Math.floor(r() * n)], y = N[Math.floor(r() * n)];
    if (e < 0.3) x.stop(); else if (e < 0.62) { if (!x.on) x.start(); } else if (e < 0.75 && x !== y) hub.setCut(x.id, y.id, true); else if (e < 0.95 && x !== y) hub.setCut(x.id, y.id, false); else if (x.on && x.s!.isHost && x !== y) x.s!.handOver(y.id);
    hub.run(r() * r() * 14, check);
  }
  for (const x of N) for (const y of N) if (x !== y) hub.setCut(x.id, y.id, false); for (const x of N) if (!x.on) x.start(); hub.run(40, check); hub.run(3);
  const last = host(N); if (last.length !== 1) throw new Error(`seed ${seed}: ${last.length} hosts at the end: ` + N.map(q => q.id + ' ' + q.s!.role + ' ' + JSON.stringify(q.s!.head) + ' v' + q.s!.voted).join(', '));
  last[0].s!.camp.shared.flags.end = 1; last[0].s!.commit(); hub.run(6); if (new Set(states(N)).size !== 1) throw new Error(`seed ${seed}: different saves at the end`); for (const [key] of safe) if (N[0].s!.camp.shared.flags[key] !== 1) throw new Error(`seed ${seed}: lost ${key}`);
  return { both, hosts, changes, safe: safe.size };
}
for (const n of [2, 3]) test(`${n} founders, 1500 random sessions of crashes, restarts and cut cables`, () => { let b = 0, h = 0, c = 0, s = 0, worst = 0; for (let i = 0; i < 1500; i++) { const o = storm(i * 7919 + n, n); b += o.both; worst = Math.max(worst, o.both); h += o.hosts; c += o.changes; s += o.safe; } console.log(`   ${h} hosts, ${c} changes, ${s} confirmed and none lost; two hosts at once for at most ${worst.toFixed(1)} s in any session`); assert.ok(c > 1000); });
void copy; void fromFlat;
