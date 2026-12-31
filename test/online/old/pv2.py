from mt_h import *
async def f(g):
    await setup(g)
    await g.E("game.save.party[0].gear={outfit:'raincoat',shoes:'waders',acc:'duckchain'};0"); await g.go('sewers',42,16,14); await g.E("st(1)"); await g.E("game.ui.toasts=[];0"); await g.shot('w1',3,False)
    await g.E("game.save.party[0].gear={outfit:'jersey',shoes:'sneakers',acc:'cap43'};0"); await g.go('stadium',14,24,13,dist=26); await g.E("st(1)"); await g.shot('w3',3,False)
    await g.E("game.save.party[0].gear={outfit:'suit',shoes:'cowboy',acc:'watch'};0"); await g.go('harbor',41,16,18,dist=26); await g.E("st(1)"); await g.shot('w6',3,False)
    await g.go('xaravgi',22,20,13); await g.E("void game.runScript(()=>game.openMap());st(.4)"); await g.shot('wm',2,True)
run(f)
