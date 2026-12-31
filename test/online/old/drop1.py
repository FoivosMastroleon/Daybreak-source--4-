from mt_h import *
async def f(g):
    await setup(g); await g.go('xaravgi',20,20,15)
    r=await g.E("""(()=>{game.save.bag.cola=2;const e=__inv.entries(game,0).find(q=>q.id==='cola');const ok=__drops.dropOne(game,e);const d=__drops.dropsOf(game)[0];const a=game.findAct();const v=a&&a.verb;a&&a.run();return [ok,!!d,v,game.save.bag.cola,__drops.dropsOf(game).length,!!game.save.drops]})()""")
    print('ALL OK' if r==[True,True,'Pick up Cola',2,0,True] else 'FAIL',r)
    await g.E("game.save.bag.cola=1;(()=>{const e=__inv.entries(game,0).find(q=>q.id==='cola');__drops.dropOne(game,e)})();0"); await g.shot('drop3d',3)
run(f)
