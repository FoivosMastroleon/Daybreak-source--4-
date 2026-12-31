import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    print(await g.E("""(async () => { const o = []; game.loadMap('xaravgi', 20, 13, 'down'); game.wait = async () => {}; game.fadeTo = async () => {}; const said = []; game.say = async t => { said.push(t); };
      // every bench, reached from every side, on every map: does he get there without walking through anything, and get up onto a free tile?
      let ok = 0, no = 0, thru = 0, badup = 0; for (const m of ['xaravgi','panorama','kritisSt','petarSt','paliatzi']) { """+calm+""" game.save.time = 1440*3 + 13*60; game.loadMap(m, 1, 1, 'down'); game.fade = 0; const w = game.world, p = game.player; for (const b of w.def.objs.filter(o => o.t === 'bench')) for (const [x, y] of [[b.x-1,b.y],[b.x+2,b.y],[b.x,b.y-1],[b.x+1,b.y-1],[b.x,b.y+1],[b.x+1,b.y+1]]) { if (w.blocked(x, y, p)) continue; __seat.st = 'off'; p.x = x; p.y = y; p.px = x*16; p.py = y*16; p.moving = false; __sit(game, b); if (__seat.st === 'off') { no++; continue; } let bad = false; for (let i = 0; i < 260 && __seat.st !== 'sit'; i++) { """+calm+""" game.update(1/30); __input.endFrame(); if (__seat.st === 'walk') { const tx = Math.round(p.px/16), ty = Math.round(p.py/16); if (w.solid[ty*w.w+tx] && ty !== b.y) bad = true; } } if (bad) thru++; __input.down('a'); game.update(1/30); __input.endFrame(); __input.up('a'); for (let i = 0; i < 60; i++) { """+calm+""" game.update(1/30); __input.endFrame(); } if (__seat.st !== 'off' || w.solid[p.y*w.w+p.x]) badup++; else ok++; } }
      o.push('benches ok ' + ok + ' unreachable ' + no + ' through things ' + thru + ' bad stand-up ' + badup);
      // perks
      const S = game.save; for (const r of [0, 10, 25, 50, 90, 150]) { S.respect = r; S.money = 100; let shown = ''; game.ui.choose = async (op) => { shown = op[0]; return shown && S.money === 100 ? 0 : op.length - 1; }; await game.shop(['frappe'], 'X'); o.push(r + ': ' + shown + ' paid ' + (100 - S.money)); }
      return o.join('\\n'); })()"""))
run(f)
