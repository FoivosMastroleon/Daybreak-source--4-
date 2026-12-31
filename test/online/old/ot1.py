from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    print(await g.E("Object.entries(game.maps).filter(([k])=>['forest','dream','moon'].includes(k)).map(([k,m])=>[k,m.w,m.h,m.objs.length,m.bus,JSON.stringify(m.npcs.map(n=>[n.id,n.x,n.y])),m.warps.length,(m.blds||[]).map(b=>[b.x,b.y,b.w,b.h])].join(' | '))"))
    for n,m,x,y,h in [('f1','forest',23,9,15),('f2','forest',25,34,15),('f3','forest',39,9,17),('f4','forest',8,24,21.5),('d1','dream',21,28,12),('d2','dream',21,9,12),('m1','moon',22,28,12),('m2','moon',22,13,12),('m3','moon',15,22,12)]:
        await g.go(m,x,y,h,js=C); await g.E("step(0.5)"); await g.shot(n)
    print(await g.E("game.r3d.dist"))
run(f)
