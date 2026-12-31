import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    for n,(m,x,y,h,fly) in {'o0':('avenue',30,20,15,0),'o1':('panorama',30,38,15,0),'o2':('panorama',2,20,15,1),'o3':('xaravgi',50,48,22,1),'o4':('petarSt',10,2,18,0),'o5':('kritisSt',10,14,15,1)}.items():
        await g.go(m, x, y, h, None, "game.save.wanted = 0;")
        if fly: await g.E("game.drugT.coke = 60; game.drugT.pey = 60; game.zoapT = 60;")
        for _ in range(12): await g.E("game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; step(0.4)")
        await g.E("game.drugT.lsd = 0; game.r3d && 0"); await g.shot(n, 6)
run(f)
