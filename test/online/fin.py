from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('dream',21,10,12,js=C+"game.set('trip',{kind:'dream',ret:{map:'home',x:1,y:4,dir:'down'},left:80,got:3,need:8});"); await g.E("step(1);"+C+"0"); await g.shot('z1',hud=True); print(await g.E("game.ui.objLine"))
    await g.go('xaravgi',22,20,12,js=C+"game.set('trip',null);"); await g.E("step(1);"+C+"game.objective('Take the bus to the Parnitha forest and find Thymios, the beekeeper.');0")
    seen=set()
    for i in range(80):
        await g.E("step(0.4)"); s=await g.E("game.cine&&game.cine.shot3d?game.cine.shot3d.kind+':'+(game.cine.shot3d.id||game.cine.shot3d.ent?.id||'me')+':'+(game.cine.t||0).toFixed(1):''"); k=s.rsplit(':',1)[0]
        if s and float(s.rsplit(':',1)[1])>1 and k not in seen: seen.add(k); print(s); await g.shot('y%d'%len(seen),hud=True)
run(f)
