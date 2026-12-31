from bt import *
S=[('mt_road','mountain',28,46,12),('mt_gate','mountain',27,33,12),('mt_house','mountain',27,22,12),('mt_s1','mountain',9,32,12),('mt_s3','mountain',42,10,12),('mt_night','mountain',29,23,22.5),('dw_forge','dwarfs',23,14,12),('dw_b2','dwarfs',35,24,12)]
async def f(g):
    await boot(g); await g.E("for(const k of ['ch2Start','yogaGo','yogaDone','dwMet','dwarfDone'])game.set(k);0")
    want=sys.argv[1:] 
    for n,m,x,y,h in S:
        if want and n not in want: continue
        if m=='dwarfs': await g.E("game.set('trip',{kind:'dwarfs',ret:{map:'home',x:1,y:5,dir:'down'},left:500,got:0,need:6});0")
        await g.go(m,x,y,h); await g.E(C+"0"); await g.E("step(.5);game.ui.toasts=[];0")
        if m=='dwarfs' : await g.E("game.world.def.objs.filter(o=>o.t==='glassnode').slice(0,6).forEach((o,i)=>{o.gone=false;o.x=%d+(i%%3)*2;o.y=%d+Math.floor(i/3)*2});0"%(x-5,y+2))
        await g.shot(n,3)
    print(await g.E("[...game.r3d.info?[game.r3d.info]:[]].length"))
run(f)
