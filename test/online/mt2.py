from bt import *
S=[('w1','mountain',26,21,12,None),('w3','dwarfs',22,11,12,None)]
async def f(g):
    await boot(g); await g.E("for(const k of ['ch2Start','yogaGo','yogaDone','dwMet','dwarfDone'])game.set(k);0")
    for n,m,x,y,h,d in S:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        if m=='dwarfs': await g.E("game.set('trip',{kind:'dwarfs',ret:{map:'home',x:1,y:5,dir:'down'},left:500,got:0,need:6});0")
        await g.go(m,x,y,h,dist=d); await g.E(C+"0"); await g.E("step(.5);game.ui.toasts=[];0"); await g.shot(n,14)
run(f)
