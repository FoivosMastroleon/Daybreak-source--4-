from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('moon',22,14,12,js=C+"game.set('trip',{kind:'moon',ret:{map:'forest',x:23,y:8,dir:'down'},left:-1,got:3,need:3,mission:true});")
    P="[game.player.x,game.player.y,+(game.player.jumpT||0).toFixed(2)].join()"
    r=[]
    for i in range(14):
        await g.E("game.player.dir='up';__input.down('up');step(0.1);__input.down('jump');step(0.1);__input.up('jump');__input.up('up');step(1.7);"); r.append(await g.E(P))
    print('jump up',r)
    r=[]
    for i in range(4): await g.E("__input.down('up');step(1);__input.up('up')"); r.append(await g.E(P))
    print('walk',r); await g.E("tap('a',0.05);step(0.5)"); print('talk',await g.E("[game.busy,JSON.stringify(game.ui.say||0).slice(0,140)].join()"))
    await g.shot('w1',hud=True)
    await g.go('dream',21,10,12,js=C+"game.set('trip',{kind:'dream',ret:{map:'forest',x:23,y:8,dir:'down'},left:-1,got:3,need:3,mission:true});")
    await g.E("__input.down('up');step(2);__input.up('up');tap('a',0.05);step(0.5)"); print('king',await g.E(P+"+' '+JSON.stringify(game.ui.say||0).slice(0,140)")); await g.shot('w2',hud=True)
    await g.go('dream',8,18,12,js=C); await g.E('step(1)'); await g.shot('w3'); await g.go('moon',33,20,12,js=C); await g.E('step(1)'); await g.shot('w4')
    await g.go('dream',30,6,12,js=C); await g.E('step(1)'); await g.shot('w5'); await g.go('moon',38,8,12,js=C); await g.E('step(1)'); await g.shot('w6')
    await g.E("game.set('trip',null)")
    for i,(k,m,x,y) in enumerate([('dream','xaravgi',22,20),('moon','avenue',22,12),('dream','panorama',30,20)]):
        await g.E("game.set('trip',null)"); await g.go(m,x,y,15,js=C+(f"Object.assign(__morph,{{kind:'{k}',t:60,max:60,map:'{m}'}});__morph.seed++;")); await g.E('step(1)'); await g.shot('w%d'%(7+i),n=40 if i<2 else 40)
run(f)
