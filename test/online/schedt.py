import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const out = []; game.startBattle = async () => 'win'; const bad = {};
      for (const m of ['xaravgi','avenue','panorama','kritisSt','petarSt','paliatzi','kormazSt','cafe','clubhouse','restaurant','market','themap','gyros','netcafe']) {
        game.busy = false; game.save.time = 1440*2 + 60; game.loadMap(m, 1, 1, 'down'); game.fade = game.fadeTarget = 0; const w = game.world, p = game.player; p.hidden = true; const wp = w.def.warps[0]; 
        let maxTries = 0, inSolid = {}, walks = 0, sits = 0, t0 = performance.now(), peds = [], lateMap = {}, dup = 0;
        for (let i = 0; i < 30*360*2; i++) { p.x = -50; p.y = -50; p.px = -800; p.py = -800; p.moving = false; game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null; game.save.party[0].hp = 80;
          if (game.save.map !== m) { out.push('LEFT MAP ' + m); break; }
          game.updateInner(1/30); __input.endFrame(); const w = game.world;
          if (i % 30 === 0) { let vis = 0; for (const e of w.ents) { if (e.hidden) continue; vis++; if (e.walk) { walks++; if (e.walk.tries > maxTries) maxTries = e.walk.tries; if (e.walk.tries > 12) bad[m + ':' + e.id + '@' + e.x + ',' + e.y + '>' + e.walk.tx + ',' + e.walk.ty] = (bad[m + ':' + e.id + '@' + e.x + ',' + e.y + '>' + e.walk.tx + ',' + e.walk.ty] || 0) + 1; } if (e.seat && e.seat.k === 1) sits++;
              if (w.solid[e.y*w.w+e.x] && !e.def.roam && !e.walk) { const q = __sched.WHO.find(z => z.id === e.id); if (!q || !q.base || q.base.x !== e.x || q.base.y !== e.y) inSolid[e.id + '@' + e.x + ',' + e.y] = 1; }
              const o = w.ents.find(z => z !== e && !z.hidden && z.x === e.x && z.y === e.y); if (o && !e.walk) dup++; }
            if (i % (30*45) === 0) peds.push(vis); } }
        out.push(m + ' vis/3h ' + peds.join(' ') + ' walks ' + walks + ' sits ' + sits + ' maxTries ' + maxTries + ' dup ' + dup + ' solid ' + Object.keys(inSolid).join(' ') + ' ms ' + ((performance.now()-t0)|0)); }
      return out.join('\\n') + '\\nBAD ' + JSON.stringify(bad); })()"""))
run(f)
