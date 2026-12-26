import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const seen = {}, stop = {}; for (const m of ['xaravgi','avenue','panorama','kritisSt','petarSt','paliatzi','kormazSt']) { game.busy = false; game.save.time = 1440*2; game.loadMap(m, 1, 1, 'down'); game.fade = game.fadeTarget = 0; const p = game.player; p.hidden = true; const st = new Map(); let mx = 0, why = '';
      for (let i = 0; i < 30*360*2; i++) { p.x = p.y = -50; p.px = p.py = -800; p.moving = false; game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null; game.updateInner(1/30); __input.endFrame(); const w = game.world;
        if (i % 10 === 0) { for (const c of w.activeCars()) if (c.stopT > mx) { mx = c.stopT; why = c.why + '@' + (c.x/16|0) + ',' + (c.y/16|0); } for (const e of w.ents) { if (e.hidden) continue; const k = e.x + ',' + e.y, q = st.get(e); if (w.tile(e.x, e.y) === 'r') { if (q && q.k === k) { q.n++; if (q.n > 12) seen[m + ' ' + e.id + '@' + k + (e.walk ? 'w' + e.walk.tries : '')] = q.n; } else st.set(e, { k, n: 0 }); } else st.delete(e); } } }
      stop[m] = mx.toFixed(1) + ' ' + why; }
      return JSON.stringify(stop) + '\\n' + JSON.stringify(seen); })()"""))
run(f)
