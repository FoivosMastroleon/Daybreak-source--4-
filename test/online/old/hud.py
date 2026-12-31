import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E = g.E
    await g.go('xaravgi', 18, 37, 15, None, "game.save.wanted = 0;")
    for _ in range(14):
        if await E("game.ui.active || game.busy"): await E("tap('a', 0.05); step(0.6)")
    print(await E("JSON.stringify({w: game.save.party[0].weapon, obj: game.ui.obj, inv: Object.keys(game.save).slice(0,40)})"))
    await E("game.save.party[0].hp = Math.round(game.save.party[0].hp*0.6); game.save.wanted = 2; const f0 = game.save.party[0]; f0.gear = f0.gear || {}; f0.gear.weapon = f0.gear.weapon || 'bat'; game.ui.choice = null; game.ui.objLine = '> Find Petar in his block and ask about the white Fiat'; step(1)"); await E('game.ui.choice = null; game.ui.say = null'); await g.shot('hud0', 3, hud=True)
    t = await E("(() => { const w = game.world, o = (w.def.trees||w.def.objs).find(o => (w.def.trees || o.t === 'orange' || /tree|pine|olive|cypress/.test(o.t)) && !w.blocked(o.x, o.y-1)); return o && [o.x, o.y]; })()"); print(t)
    print(await E("(() => { const c = {}; for (const o of game.world.def.objs) c[o.t] = (c[o.t]||0)+1; return JSON.stringify(c); })()"))
    if t: await E(f"(() => {{ const p = game.player; p.x={t[0]}; p.y={t[1]}-1; p.px=p.x*16; p.py=p.y*16; p.moving=false; game.save.wanted=0; }})(); step(1); game.ui.choice = null; game.ui.say = null"); await g.shot('hud1', 5, hud=True)
run(f)
