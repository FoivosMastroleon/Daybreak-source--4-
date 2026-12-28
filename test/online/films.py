import sys; sys.path.insert(0,'/home/claude')
from mt_h import *
async def f(g):
    E=g.E
    await setup(g); await g.go('xaravgi',22,20,14)
    for n in (2,4,6):
        await E("game.scene='world';game.busy=true;window.FD=0;__HOOKS.film(game,%d).then(()=>FD=1);0"%n)
        await E("st(3)"); await g.shot(f'film{n}a',0.1,hud=True); await E("st(5.5)"); await g.shot(f'film{n}b',0.1,hud=True)
        for _ in range(30):
            if await E("FD"): break
            await E("tap('start',.05);st(1)")
        P(n,await E("FD"))
run(f,w=1000,h=660,gfx='cur')
