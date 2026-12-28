"""fishing, batting and balance with REAL key presses and the game's own loop (nothing stepped by the test)"""
import sys; sys.path.insert(0,'/home/claude')
from mt_h import *
bad=[]
def ok(c,t):
    P(('  ok  ' if c else '  BAD ')+t)
    if not c: bad.append(t)
async def f(g):
    await setup(g); kb=g.pg.keyboard; pg=g.pg
    async def until(e,s=15):
        import time; t=time.time()
        while time.time()-t<s:
            if await g.E('!!('+e+')'): return True
            await asyncio.sleep(.03)
        return False
    async def fish(mp,x,y):
        await g.go(mp,x,y,14); await g.E(f"at({x},{y},'down');game.save.flags.fishDay=0;window.__pause=false;0")
        await g.E("game.lastObj={t:'fishspot'};game.runScript(()=>__SCRIPTS.obj_fishspot(game,null),'free');0")
        assert await until("game.ui.choice"); await asyncio.sleep(.5); await kb.press('z',delay=250)
    await fish('harbor',30,18)
    ok(await until("__fish.on&&__fish.bar",60),'a bite comes')
    await pg.screenshot(path='/home/claude/wk/fish.png')
    ok(await until("Math.abs(__fish.x-__fish.c)<__fish.z*.6"),'needle passes the green'); await kb.press('z',delay=150)
    ok(await until("!__fish.on",3),'Z ends it')
    ok(await until("game.ui.choice",6),'asks: again?'); await asyncio.sleep(.5); await kb.press('z',delay=250)
    ok(await until("__fish.on&&!__fish.bar",4),'waiting for the next bite'); await kb.press('x',delay=250)
    ok(await until("!game.busy",3),'X leaves while waiting'); await asyncio.sleep(.3)
    await kb.press('Enter',delay=250); ok(await until("game.pause",3),'the menu opens again'); await kb.press('Enter',delay=250); await until("!game.pause")
    await fish('harbor',30,18); await until("__fish.bar&&__fish.on"); await kb.press('Escape',delay=250); ok(await until("!game.busy",3),'Escape leaves the bar')
    await g.E("game.save.money=50;game.runScript(()=>__SCRIPTS.ct_coach(game,null),'free');0"); await until("game.ui.choice"); await asyncio.sleep(.5); await kb.press('z',delay=250)
    ok(await until("__fish.on"),'batting starts'); await asyncio.sleep(.4); await kb.press('z',delay=250); ok(await until("!__fish.on",2),'Z swings'); ok(await until("__fish.on",25),'next pitch'); await kb.press('x',delay=250); ok(await until("!__fish.on",2),'X stops')
    P('BAD: '+str(bad) if bad else 'ALL FINE')
run(f,gfx='cur',w=900,h=660)
