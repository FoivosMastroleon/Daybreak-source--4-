from mt_h import *
async def f(g):
    await setup(g)
    C="game.save.wanted=0;"
    async def pic(n,m,x,y,h,dist=None,js='',sec=2.5,gear=None):
        if gear: await g.E(f"game.save.party[0].gear={json.dumps(gear)};0")
        await g.go(m,x,y,h,dist=dist); await g.E(f"st({sec})"); await g.E("game.ui.toasts=[];0"); 
        if js: await g.E(js)
        await g.shot(n,3,False)
    await pic('p1','xaravgi',33,10,17,13,gear={'outfit':'leather','shoes':'cowboy','acc':'bandana'})
    await pic('p2','sewers',30,24,14,None,gear={'outfit':'raincoat','shoes':'waders','acc':'duckchain'})
    await pic('p3','lantern',13,12,21,14,gear={'outfit':'varsity','shoes':'volts','acc':'phones'})
    await pic('p4','overlook',12,8,18,15,gear={'outfit':'robe','shoes':'slippers','acc':'crown'})
    await pic('p5','harbor',41,13,18,16,gear={'outfit':'raincoat','shoes':'boots'})
    await pic('p6','avenue',13,9,22,14,gear={'outfit':'hivis','shoes':'boots'})
    await pic('p7','stadium',41,5,13,13,gear={'outfit':'jersey','acc':'cap43','shoes':'sneakers'})
    await pic('p8','xaravgi',6,19,12,None,gear={'outfit':'tracksuit','shoes':'volts','acc':'goldchain'})
    await pic('p9','xaravgi',29,19,12,None)
run(f)
