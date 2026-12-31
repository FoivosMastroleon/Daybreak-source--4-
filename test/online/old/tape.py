from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('home',4,4,9); await E("game.set('gunDone');void game.runScript(()=>__scripts.onWake(game,null));st(1)")
    for i in range(3): await E("tap('a',.05);st(.35)")
    P(await E("[game.save.map,game.ui.say&&game.ui.say.text].join()"))
    for i in range(4):
        if await E("game.save.map==='xaravgi'&&!!game.ui.say"): break
        await E("tap('a',.05);st(1.2)")
    P(await E("[game.save.map,game.ui.say&&game.ui.say.text].join()"))
    await g.shot('t1',1.2,hud=True); await g.shot('t2',1.2,hud=True)
    for i in range(12): await E("if(game.ui.say)tap('a',.05);st(.5)")
    await E("st(2)"); await g.shot('t3',0.6,hud=True)
    P(await E("[game.save.map,game.flag('ch2Done'),game.world.ents.some(e=>e.id==='inspector'),game.busy].join()"))
    # walk into the tape
    P(await E("(async()=>{const p=game.player;at(17,19,'left');__input.down('left');await st(2);__input.up('left');const a=(p.px/16).toFixed(2);at(16,21,'up');__input.down('up');await st(2);__input.up('up');return a+' '+(p.py/16).toFixed(2)})()"))
    await E("game.set('o2Start');game.set('o2Book');game.set('o2Shop');game.busy=false;const p=game.player;at(43,22,'left');p.z=p.zFrom=6.75;st(.5)"); await g.shot('t4',1,hud=True)
    P(await E("[game.player.z,JSON.stringify(game.ui.obj),JSON.stringify(game.prompt||0)].join()"))
    o=Image.new('RGB',(1500,1100))
    for i,n in enumerate(['t1','t2','t3','t4']): o.paste(Image.open(D+n+'.jpg').convert('RGB').resize((750,550)),((i%2)*750,(i//2)*550))
    o.save(D+'tape79.jpg',quality=90)
run(f)
