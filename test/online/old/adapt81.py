# a slow machine steps down without breaking; so does changing the window's size
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',21,20,13)
    S="JSON.stringify([game.r3d.sun.shadow.mapSize.x,+game.r3d.quality.toFixed(2),game.r3d.rp.ao,game.r3d.tiltOn,game.r3d.canvas.width,game.r3d.rp.rt.width])"
    P(await E(S)); await E("window.__noAdapt=false;0")
    for i in range(7): await E("(()=>{const r=game.r3d;r.ema=.2;for(let k=0;k<60;k++){r.adapt(.05)}step(.1)})()"); P(await E(S))
    await g.shot('q_low',0.05,hud=True); await g.pg.set_viewport_size({'width':900,'height':700}); await E("st(.4)"); P(await E(S)); await g.shot('q_small',0.05,hud=True)
run(f)
