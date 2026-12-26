import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E=g.E
    await g.go('xaravgi', 14, 12, 15, 12, "game.save.wanted = 0;")
    print(await E("""(() => { const u0 = game.update.bind(game), o = []; game.startBattle = async () => {}; game.update = dt => { game.save.wanted = 0; if (!__seat.busy) { game.ui.say = null; } u0(dt); }; for (let i=0;i<30;i++) { game.busy=false; game.ui.say=null; step(0.2); } const b = game.world.def.objs.find(o => o.t === 'bench'); o.push(!!game.drive, __seat.st, game.busy, game.ui.active); __sit(game, b, true); o.push(__seat.st); for (let i = 0; i < 30; i++) { step(0.1); o.push(__seat.st + ' ' + game.player.sitK + ' ' + __seat.busy + ' ' + game.busy + ' ' + game.ui.active); } return o.join('\\n'); })()"""))
    for i in range(260):
        await E("(async () => { step(0.15); await new Promise(r => setTimeout(r, 3)); if (game.ui.say) { __input.down('a'); step(0.05); __input.up('a'); } })()")
        if i in (12, 38, 75): await g.shot(f'smk{i}', 3)
        if i % 20 == 0: print(i, await E("__seat.st + ' ' + __seat.busy + ' ' + game.player.smokeT + ' ' + game.busy"))
        if not await E("__seat.busy"): print('done', i); break
    print(await E("__seat.st")); await E("tap('a', 0.05); step(2)"); print(await E("__seat.st + ' ' + game.player.x + ',' + game.player.y"))
run(f)
