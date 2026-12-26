from h import *
async def f(g):
    await g.E("game.loadMap('xaravgi',30,10,'down');0")
    j=await g.E("(()=>{const t=game.world.traffic;if(!t.started)t.build();const j=t.junctions.filter(j=>j.lit);return j.map(q=>[Math.round(q.rect.x/16),Math.round(q.rect.y/16)])})()"); print(j)
    x,y=j[1]; await g.go('xaravgi',x-2,y+4,13); await g.E("game.ui.say=null;game.busy=true;0"); await g.shot('tl3',25)
run(f)
