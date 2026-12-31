# the title screen with its menu, wide and narrow; and the same HUD with a keyboard
import sys
from strip import *
tag=sys.argv[1]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,19)
    await E("(async()=>{game.scene='title';game.busy=false;game.ui.choice=null;void game.titleMenu();await st(2);game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,600))})()"); await g.shot(f'u_title_{tag}',0.05,hud=True)
    P(1); await E("(async()=>{tap('down',.05);await st(.5);game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,600))})()"); await g.shot(f'u_title2_{tag}',0.05,hud=True); P(await E("game.ui.choice&&game.ui.choice.idx+' '+game.ui.choice.opts.join()"))
run(f)
