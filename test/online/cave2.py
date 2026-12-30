import sys
from ck_h import *
PT=[(20,7),(24,11),(6,14)]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await E("game.set('ch2Start');game.set('job_trance','active');game.set('trPass');game.set('trIn');game.set('trD',3);game.set('trDone');0")
    await g.go('cave',14,8,14); await E(ADV); ims=[]
    # close-ups: the camera comes near
    for i,(x,y) in enumerate(PT):
        await E(f"window.__dist=13;game.player.hidden=false;at({x},{y},'down')"); ims.append((await pic(g,50,(0,0,1200,880))).resize((860,630)))
    sheet([ims],"cave_near")
run(f)
