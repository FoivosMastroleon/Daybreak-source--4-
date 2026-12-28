# the opening film never gets stuck, whatever you press and whenever; the game starts after it
import sys; sys.path.insert(0,'/home/claude')
from mt_h import *
async def f(g):
    await setup(g)
    for every,key in ((.8,'a'),(2.1,'a'),(3.7,'a'),(5.1,'a'),(9.2,'a'),(1.0,'start'),(7.0,'start'),(12.3,'start'),(999,'a')):
        await g.E("game.busy=true;window.DONE=0;__intro(game).then(()=>DONE=1);0"); t=0; nx=every
        while t<75 and not await g.E("DONE"):
            await g.E("st(.5)"); t+=.5
            if t>=nx: await g.E(f"tap('{key}',.05)"); nx+=every
        print('ok  ' if await g.E("DONE&&!game.cine&&!game.player.hidden") else 'FAIL',key,every,'over after',t,flush=True)
run(f,gfx='cur')
