import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    await g.go('xaravgi', 20, 13, 18.5, 8, "game.startBattle = async () => {};")
    print(await E("""(() => { const o = [], w = game.world, p = game.player, b = w.def.objs.filter(o => o.t === 'bench')[1]; const st = n => { for (let i = 0; i < n; i++) { """+calm+""" game.update(1/30); __input.endFrame(); } };
      st(5); o.push('seated ' + w.ents.filter(e => !e.hidden && e.seat).map(e => e.id + e.x + ',' + e.y + ' px' + e.px.toFixed(0)));
      p.x = 20; p.y = 13; p.px = 320; p.py = 208; __sit(game, b); st(120); o.push('me ' + __seat.st + ' ' + p.x + ',' + p.y + ' px ' + p.px.toFixed(0) + ' exit ' + JSON.stringify(__seat.exit)); 
      __input.down('a'); st(1); o.push(__seat.st); __input.up('a'); for (let k = 0; k < 6; k++) { st(8); o.push(__seat.st + ' k' + __seat.k.toFixed(2) + ' ' + p.x + ',' + p.y + ' px ' + p.px.toFixed(0) + ',' + p.py.toFixed(0) + ' mv ' + p.moving + ' ui ' + game.ui.active); }
      const u = game.ui.toast.bind(game.ui); console.error; try { HOOKS_T = 1; } catch {} game.save.respect = 0; try { __hooks && __hooks.tick && __hooks.tick(game, 0.03); } catch (e) { o.push('TICK ' + e.stack.slice(0, 400)); } st(2); game.save.respect = 11; st(2); o.push(JSON.stringify(game.ui.banner), game.ui.toasts.map(t => t.text)); return o.join('\\n'); })()"""))
    print(g.errs[:3]); await g.shot('rs0', 3)
    await E("game.save.respect = 62; void game.runScript(() => game.startMenu())"); print('menu'); await E("step(0.4)"); print('stepped'); await g.shot('rs2', 2, hud=True)
run(f)
