import sys; sys.path.insert(0, '/home/claude'); from h import *
Q="JSON.stringify({seat:__seat.st,busy:__seat.busy,gb:game.busy,x:game.player.x,y:game.player.y,sc:game.scene,ui:game.ui.active,k:game.player.sitK,fh:__flight.h, t:(game.ui.toasts||[]).map(t=>t.text)})"
async def f(g):
    E=g.E
    await g.go('xaravgi', 14, 12, 15, 12, "game.save.wanted = 0; game.world.ents.forEach(e => { if (e.def && e.def.trainer) e.hidden = true; });")
    await E("game.startBattle = async () => {}; const u0 = game.update.bind(game); game.update = dt => { game.save.wanted = 0; u0(dt); }; game.world.ents.forEach(e => { if (/cop/.test(e.id)) e.hidden = true; }); 0")
    for _ in range(14):
        await E("step(0.4)"); 
        if await E("game.ui.active || game.busy"): await E("tap('a', 0.05); step(0.6)")
    print(await E(Q)); await E("game.save.bag = game.save.bag || {}; window.__sit(game, game.world.def.objs.find(o => o.t === 'bench'), true); step(2.5)"); print(await E(Q))
    for i in range(60):
        await E("(async () => { step(0.5); await new Promise(r => setTimeout(r, 5)); if (game.ui.active) { __input.down('a'); step(0.05); __input.up('a'); } })()")
        if i in (3, 12, 30): await g.shot(f'smk{i}', 3)
        if i % 8 == 0: print(i, await E(Q))
        if i > 5 and not await E("__seat.busy"): print('done', i); break
    print(await E(Q)); await E("tap('a', 0.05); step(2)"); print('up', await E(Q))
    # a fight begins while he is seated, and one while he flies
    await E("window.__sit(game, game.world.def.objs.find(o => o.t === 'bench')); step(3); HOOKS_ = 1"); print(await E(Q))
    k = await E("Object.keys(game).filter(k => /trainer|battle/i.test(k)).join()"); print(k)
run(f)
