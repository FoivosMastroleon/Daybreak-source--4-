import test from 'node:test';
import assert from 'node:assert/strict';
import { fromFlat, toFlat, saveView, found, Differ, apply, copy, newer, MAX_FOUNDERS } from '../src/net/campaign';

export const flat = () => ({ v: 1, wide: 1, name: 'MARS', map: 'home', x: 1, y: 3, dir: 'down', money: 20, respect: 0, party: [{ arch: 'rookie', name: 'MARS', level: 5, xp: 0, hp: 84, moves: [], gear: { outfit: 'hoodie' } }], bag: { koulouri: 3 }, flags: { v50: true, obj: 'Go to BYTE ME', met: { kiosk: true }, forms: ['cat'] }, time: 600, wanted: 0, gearBag: {} } as any);

test('an old save goes through a campaign and comes back the same', () => {
  const s = flat(); s.box = [{ name: 'X' }]; s.flags.odd = { deep: [1, 2] }; assert.deepEqual(toFlat(fromFlat(s)), s);
});
test('the view behaves like a plain save', () => {
  const c = fromFlat(flat()), g = saveView(c, () => 'me');
  g.money += 5; g.flags.gunDone = true; g.flags.forms.push('bear'); g.bag.lsd = 1; g.time += 1; delete g.flags.obj;
  assert.equal(c.players.me.money, 25); assert.equal(c.shared.flags.gunDone, true); assert.deepEqual(c.players.me.flags.forms, ['cat', 'bear']); assert.equal(c.shared.time, 601); assert.equal('obj' in g.flags, false);
  assert.equal(g.flags.nothing, undefined); assert.equal(({ ...g }).money, 25); assert.equal(({ ...g, x: 9 }).x, 9); assert.equal(JSON.parse(JSON.stringify({ ...g })).flags.gunDone, true);
  assert.ok(Object.keys(g.flags).includes('met') && Object.keys(g.flags).includes('gunDone')); g.flags = { a: 1, met: { z: true } }; assert.deepEqual(c.shared.flags, { a: 1 }); assert.deepEqual(c.players.me.flags, { met: { z: true } });
});
test('three people: one story, three wallets', () => {
  let who = 'a'; const c = found('k', [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }, { id: 'c', name: 'C' }], flat, 1), g = saveView(c, () => who);
  g.money += 100; g.flags.ch1Done = true; g.flags.forms.push('frog'); g.bag.koulouri--; g.party[0].level = 9;
  who = 'b'; assert.equal(g.money, 20); assert.equal(g.flags.ch1Done, true); assert.deepEqual(g.flags.forms, ['cat']); assert.equal(g.bag.koulouri, 3); assert.equal(g.party[0].level, 5); g.gearBag.leather = 1;
  who = 'c'; assert.deepEqual(g.gearBag, {});
});
test('a campaign has 2 or 3 different founders', () => {
  const p = (n: number) => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' }));
  assert.throws(() => found('k', p(1), flat, 1)); assert.throws(() => found('k', p(MAX_FOUNDERS + 1), flat, 1)); assert.throws(() => found('k', [p(1)[0], p(1)[0]], flat, 1)); found('k', p(2), flat, 1);
});
test('changes are found without being announced, and applying them gives the same campaign', () => {
  const c = found('k', [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], flat, 1), d = new Differ(c), other = copy(c);
  c.players.a.party[0].hp = 3; c.players.b.bag.lsd = 2; c.shared.flags.job_dog = 'active'; delete c.shared.flags.obj; c.shared.map = 'xaravgi'; c.players.a.box = [];
  const ops = d.take(c); assert.equal(ops.length, 6); apply(other, JSON.parse(JSON.stringify(ops))); assert.deepEqual(other, c); assert.equal(d.take(c).length, 0);
});
test('changes cannot reach outside the campaign', () => {
  const c = found('k', [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }], flat, 1), before = copy(c);
  apply(c, [[['shared', '__proto__', 'x'], 1], [['founders', '0'], { id: 'z' }], [['players', 'z', 'money'], 9], [['players', 'a'], {}], [['term'], 99]] as any); assert.deepEqual(c, before); assert.equal(({} as any).x, undefined);
});
test('newer', () => { assert.ok(newer({ term: 2, rev: 1 }, { term: 1, rev: 99 }) > 0); assert.ok(newer({ term: 1, rev: 2 }, { term: 1, rev: 3 }) < 0); });
