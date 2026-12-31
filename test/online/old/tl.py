from h import *
async def f(g):
    for m in ('xaravgi','avenue','lantern'):
        await g.E(f"game.loadMap('{m}',30,10,'down');0")
        print(m, await g.E("(()=>{const t=game.world.traffic;if(!t.started)t.build();return t.junctions.length+' junctions, lit '+t.junctions.filter(j=>j.lit).length})()"))
    await g.go('lantern',14,14,20); await g.E("game.ui.say=null;game.busy=true;0"); await g.shot('tl1',25)
    await g.go('avenue',30,9,13); await g.E("game.ui.say=null;game.busy=true;0"); await g.shot('tl2',25)
run(f)
