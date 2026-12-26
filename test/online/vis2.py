import sys,time; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    E=g.E; calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
    t=time.time(); await g.go('themap', 8, 6, 23, None, ""); print('go', time.time()-t); await E("(() => { for (let i = 0; i < 60; i++) { "+calm+" game.update(1/30); } })()"); print('upd', time.time()-t); await g.shot('life4', 2); print('shot', time.time()-t)
    await E("(() => { for (const p of ['gioni','thanasis','zoe','eleni','loukoumas','amara','katina','angelos','rosa','dimitra','papadakis']) (game.save.flags.met = game.save.flags.met || {})[p] = true; "+calm+" game.runScript(() => game.openPeople()); })()"); print('open')
    await E("step(0.2)"); await E("(() => { game.peopleView.sel = 33; })()"); await E("step(0.2)"); print(await E("game.peopleView.sel")); await g.shot('life5', 2, hud=True)
run(f)
