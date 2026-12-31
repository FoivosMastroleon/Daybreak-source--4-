from bt import *
async def f(g):
    await boot(g)
    for n,m,x,y,h in [('n_club','kormazSt',18,9,22.5),('n_club2','kormazSt',18,9,20.5),('n_ribs','xaravgi',15,5,22.5),('n_smoke','xaravgi',29,16,22.5)]:
        await g.E(f"game.loadMap('{m}',{x},{y},'up');game.save.time=2*1440+{h}*60;game.set('obj','');step(1);0"); await g.shot(n,2)
run(f)
