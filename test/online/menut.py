import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E=g.E
    async def run_(s=0.5):
        for _ in range(int(s/0.1)): await E("(async () => { step(0.1); await new Promise(r => setTimeout(r, 1)); })()")
    async def tap(k): await E(f"tap('{k}', 0.05)"); await run_(0.3)
    S="JSON.stringify({sc:game.scene,map:game.save.map,x:game.player.x,y:game.player.y,money:game.save.money,t:Math.round(game.save.time),busy:game.busy,ch:game.ui.choice&&(game.ui.choice.opts||game.ui.choice.options),sel:game.ui.choice&&(game.ui.choice.sel??game.ui.choice.i),say:game.ui.say&&game.ui.say.text,fade:game.fade,hp:game.save.party[0].hp})"
    await g.go('xaravgi', 18, 34, 15, None, "game.save.wanted = 0; game.world.ents.forEach(e => { if (e.def && e.def.trainer) e.hidden = true; }); game.ui.choice = null;")
    await run_(1); 
    for _ in range(10):
        if await E("game.ui.active || game.busy"): await tap('a')
    print(await E(S))
    # save, spend, walk away, load
    await E("game.save.money = 77; game.persist(); game.save.money = 5; game.player.x = 20; game.player.px = 320; game.drugT.coke = 30; game.save.party[0].hp = 20")
    await tap('start'); await run_(0.5); await g.shot('menu0', 3, hud=True); print(await E(S))
    n = await E("(game.ui.choice.opts||game.ui.choice.options).findIndex(o => String(o.label||o).startsWith('LOAD'))"); print('load idx', n)
    for _ in range(n): await tap('down')
    await tap('a'); await run_(2.0); await tap('a'); await run_(1); print(await E(S)); 
    await g.shot('menu1', 2, hud=True); await tap('up'); await tap('a'); await run_(2.5); print('after load', await E(S), await E("game.drugT.coke"))
    await tap('start'); await run_(0.4)
    for _ in range(n+1): await tap('down')
    await tap('a'); await run_(2.0); await tap('a'); await run_(0.6); print(await E(S)); await tap('up'); await run_(0.1); await tap('a'); await run_(3.0); print('after exit', await E(S)); await g.shot('menu2', 4, hud=True)
    await tap('a'); await run_(3); print('continue', await E(S))
run(f)
