from bt import *
async def f(g):
    await boot(g)
    await g.E("fl('metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','ch1Done','metGioni');game.save.time=1440+15*60;game.loadMap('xaravgi',24,20,'down');0"); print(await g.E("quiet(60)")); await show(g,'after ch1')
    await g.E("game.set('tookBus');game.loadMap('panorama',24,24,'up');step(1.5);0"); print(await g.E("JSON.stringify(game.world.ents.filter(e=>e.id==='ray').map(e=>[e.x,e.y,e.hidden,!!e.seat]))"),await g.E("tgt()"))
    await g.E("game.runScript(()=>__SCRIPTS.em_ray(game,null));0"); print(await g.E("quiet(60)")); await show(g,'ray')
    await g.E("game.loadMap('home',1,4,'down');window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'slept -> ch2 call')
    # ch2 done
    await g.E("window.pickI=0;fl('rentAssigned','rentKiosk','rentSouvlaki','rentCafe','rentDone','ch2Wheels','ch2WheelsDone','gunDone','sidedKormaz','ch2Done');game.save.time+=300;game.loadMap('xaravgi',22,20,'down');game.refreshNpcs();0"); print(await g.E("quiet(60)")); await show(g,'after ch2')
    await g.E("game.runScript(()=>__SCRIPTS.kiosk(game,null));0"); print(await g.E("quiet(60)")); await show(g,'notebook')
    await g.E("game.save.time=Math.floor(game.save.time/4320)*4320+4320+2100;game.runScript(()=>__SCRIPTS.shopOwner(game,null));0"); print(await g.E("quiet(60)")); await show(g,'shop')
    await g.E("{const l=game.maps.xaravgi.loot.find(q=>q.id==='xaravgi:5');const p=game.player;p.x=l.x;p.y=l.y+1;p.px=p.x*16;p.py=p.y*16;p.z=p.zFrom=l.h}step(1);0"); print(await g.E("game.player.z"),await g.E("quiet(60)")); await show(g,'jar')
    await g.E("game.player.z=game.player.zFrom=0;game.loadMap('home',1,4,'down');window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'slept -> ch3 call')
run(f)
