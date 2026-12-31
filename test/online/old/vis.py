import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E=g.E; calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
    # a car in the middle of a turn, 3 moments
    await g.go('xaravgi', 13, 8, 17, 20, "game.startBattle = async () => {};")
    ok = await E("(() => { const w = game.world, p = game.player; for (let i = 0; i < 9000; i++) { p.hidden = true; "+calm+" game.update(1/30); const c = w.traffic.cars().find(c => c.turn && c.turn.s / c.turn.len > 0.15 && c.turn.s / c.turn.len < 0.3 && c.y > 60 && c.x > 100); if (c) { window.__c = c; p.x = Math.round((c.x+c.w/2)/16); p.y = Math.round((c.y+c.h/2)/16)+2; p.px = p.x*16; p.py = p.y*16; return [c.x,c.y,c.turn.dir]; } } return null; })()"); print(ok)
    for i in range(3): await g.shot(f'turn{i}', 3); await E("(() => { for (let i = 0; i < 9; i++) { "+calm+" game.update(1/30); } })()")
    # the square: afternoon and evening
    for i,(h,x,y) in enumerate([(16.6,21,24),(18.4,21,26),(9.3,19,12),(23,24,16)]):
        await g.go('xaravgi', x, y, h, 24, ""); await E("(() => { game.player.hidden = false; for (let i = 0; i < 90; i++) { "+calm+" game.update(1/30); } })()"); await g.shot(f'life{i}', 5)
    await g.go('themap', 8, 6, 23, None, ""); await E("(() => { for (let i = 0; i < 60; i++) { "+calm+" game.update(1/30); } })()"); await g.shot('life4', 4)
    await E("for (const p of ['gioni','thanasis','zoe','eleni','loukoumas','amara','katina','angelos','rosa','dimitra','papadakis']) (game.save.flags.met = game.save.flags.met || {})[p] = true; "+calm+" game.runScript(() => game.openPeople())")
    await E("step(0.2)"); await E("game.peopleView.sel = game.peopleView && 33"); await E("step(0.2)"); print(await E("game.peopleView.sel")); await g.shot('life5', 2, hud=True)
run(f)
