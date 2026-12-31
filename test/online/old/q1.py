from bt import *
async def f(g):
    await boot(g)
    print(await g.E("JSON.stringify(game.maps.xaravgi.warps.map(w=>[w.x,w.y,w.dir,w.to]))"))
    print(await g.E("JSON.stringify([[28,15],[24,17],[31,17],[4,14],[5,16],[33,31],[15,17],[17,24],[8,29],[18,33]].map(([x,y])=>[x,y,'->',RM.x('xaravgi',x),RM.y('xaravgi',y)]))"), await g.E("game.flag('obj')"))
    print(await g.E("JSON.stringify(game.maps.xaravgi.blds.map(b=>[b.id,b.x,b.y,b.w,b.h]))"))
    for n,m,x,y in [('w_byte','xaravgi',4,16),('w_smoke','xaravgi',28,16),('w_ribs','xaravgi',14,5),('w_market','xaravgi',8,30)]:
        await g.E(f"game.loadMap('{m}',RM.x('{m}',{x}),RM.y('{m}',{y}),'up');game.save.time=2*1440+12*60;game.set('obj','');step(1);0"); await g.shot(n,2)
run(f)
