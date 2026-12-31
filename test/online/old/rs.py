import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    await g.go('xaravgi', 20, 13, 15, 8, "game.startBattle = async () => {};")
    # a neighbour sits down, then you; then the other way round
    print(await E("""(() => { const o = [], w = game.world, p = game.player, b = w.def.objs.filter(o => o.t === 'bench')[1]; const st = n => { for (let i = 0; i < n; i++) { """+calm+""" game.update(1/30); __input.endFrame(); } };
      const z = w.ents.find(e => e.id === 'kormazGuy'); w.ents.forEach(e => { if (e !== z && Math.abs(e.x-21) < 4 && Math.abs(e.y-11) < 4) e.hidden = true; }); st(5); const who = w.ents.filter(e => !e.hidden && e.seat).map(e => e.id + e.x + ',' + e.y); o.push('seated ' + who); 
      p.x = 20; p.y = 13; p.px = 320; p.py = 208; __sit(game, b); o.push('path ' + __seat.way.map(q => (q.x/16).toFixed(1) + ',' + (q.y/16).toFixed(1)).join(' ')); st(120); o.push('me ' + __seat.st + ' ' + p.x + ',' + p.y + ' px ' + p.px.toFixed(0)); 
      return o.join('\\n'); })()"""))
    print(await E("""(() => { const o = [], w = game.world, p = game.player, b = w.def.objs.filter(o => o.t === 'bench')[1]; const st = n => { for (let i = 0; i < n; i++) { """+calm+""" game.update(1/30); __input.endFrame(); } }; const z = w.ents.find(e => e.id === 'kid1' ) || w.ents[0]; z.hidden = false; z.away = false; z.key = 'x'; z.busy = false; z.seat = { b, k: 1, up: false, t: 0, fx: 22, fy: 11 }; z.x = 22; z.y = 10; z.px = b.x*16+15; z.py = b.y*16-1.5; z.sitPose = 3; z.goal = null; const px0 = p.px; for (let i=0;i<60;i++) { z.key = __sched.whereNow ? z.key : ''; st(1); z.seat = z.seat || null; } o.push('budged ' + px0.toFixed(0) + ' -> ' + p.px.toFixed(0) + ' neighbour ' + z.px.toFixed(0) + ' ' + !!z.seat); __seat.pose = 1; return o.join('\\n'); })()""")); await g.shot('rs0', 12)
    print(await E("""(() => { const o = [], p = game.player; const st = n => { for (let i = 0; i < n; i++) { """+calm+""" game.update(1/30); __input.endFrame(); } }; __input.down('a'); st(1); __input.up('a'); st(60); o.push('up ' + __seat.st + ' at ' + p.x + ',' + p.y + ' free ' + !game.world.blocked(p.x, p.y, p));
      // ranks
      game.ui.toasts = []; game.save.respect = 0; st(2); game.save.respect = 11; st(2); o.push(JSON.stringify(game.ui.banner), game.ui.toasts.map(t => t.text)); return o.join('\\n'); })()""")); await E("game.save.respect = 34; game.ui.banner && (game.ui.banner.t = 3)"); await E("step(0.1)"); await g.shot('rs1', 3, hud=True)
    await E("game.ui.banner = null; game.save.respect = 62; void game.runScript(() => game.startMenu())"); await E("step(0.4)"); await g.shot('rs2', 2, hud=True)
    for _ in range(3): await E("tap('down', 0.05); step(0.1)")
    await E("tap('a', 0.05)"); await E("(async () => { for (let i = 0; i < 20; i++) { step(0.05); await new Promise(r => setTimeout(r, 1)); } })()"); await g.shot('rs3', 2, hud=True)
run(f)
