from bt import *
PRE="fl('metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','ch1Done','metGioni','o1Start','o1Ray','o1Done','tookBus','ch2Start','rentAssigned','rentKiosk','rentSouvlaki','rentCafe','rentDone','ch2Wheels','ch2WheelsDone','gunDone','sidedKormaz','ch2Done','o2Start','o2Book','o2Shop','o2Roof','o2Done','ch3Start');game.save.time=6*1440+15*60;game.save.party[0].level=12;game.save.bag.beer=0;"
async def f(g):
    await boot(g)
    if len(sys.argv)<2 or 'a' in sys.argv[1]:
        await g.E(PRE+"game.loadMap('panorama',40,24,'up');game.set('runnerCaught');game.set('glassTrip');__HOOKS.badTrip(game,6);0"); await g.E("step(3);0"); print('bad',await g.E("[__bad.on,__bad.k,game.drugT.lsd].join(' ')")); await g.E("step(4);0"); print(await g.E("quiet(60)")); await show(g,'after glass')
        await g.E("fl('petarJoined','ch3Done','momCar','momCarDone');game.loadMap('xaravgi',22,20,'down');0"); print(await g.E("quiet(60)")); await show(g,'o3')
        await g.E("void game.takeDrug('lsd');0"); print(await g.E("quiet(12)")); await g.E("step(8);0"); await show(g,'on lsd'); print(await g.E("JSON.stringify(game.world.ents.filter(e=>e.id==='hatman').map(e=>[e.x,e.y]))"), await g.E("[__bad.on,window.__badtrip].join()")); await g.shot('hat',2,True)
        await g.E("game.runScript(()=>__SCRIPTS.hatman(game,null));0"); print(await g.E("quiet(60)")); await show(g,'hat talk')
        await g.E("game.drugT.lsd=0.1;game.loadMap('home',1,4,'down');step(1);window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'-> ch4'); await g.E("window.pickI=0;0")
    if len(sys.argv)<2 or 'b' in sys.argv[1]:
        await g.E(PRE+"fl('runnerCaught','petarJoined','ch3Done','momCar','momCarDone','o3Start','o3Talk','o3Done','ch4Start','ch4Deal','binoCar','binoCarDone','ch4Done');game.set('call',null);game.loadMap('xaravgi',22,20,'down');0"); print(await g.E("quiet(60)")); await show(g,'forest call')
        await g.E("fl('forestAsked','sawKing','gotComb','shroom_a1','shroom_a2','shroom_a3','forestDone');0"); print(await g.E("quiet(60)")); await show(g,'o4')
        await g.E("game.loadMap('home',1,4,'down');window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'-> ch5')
        await g.E("window.pickI=0;fl('beatPanaz1','beatPanaz2','beatPanaz3','ch5Tail','ch5Tailed','ch5Done');game.set('ch5Active',false);game.save.respect=28;game.loadMap('xaravgi',22,20,'down');0"); print(await g.E("quiet(60)")); await show(g,'o5')
        await g.E("game.save.bag.moonglass=6;game.save.bag.dreamglass=5;step(1.5);0"); print(await g.E("tgt()"))
        await g.E("game.loadMap('forest',23,9,'up');step(.5);game.runScript(()=>__SCRIPTS.thymios(game,null));0"); print(await g.E("quiet(60)")); await show(g,'hank')
        await g.E("game.loadMap('home',1,4,'down');window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'-> ch6')
        await g.E("window.pickI=0;fl('ch6Proof','ch6Card','ch6CardGot','ch6Heist','hasDrive','beatMorello');game.loadMap('xaravgi',22,20,'down');0"); print(await g.E("quiet(60)")); await show(g,'o6')
        await g.E("game.save.time=Math.floor(game.save.time/1440)*1440+22.5*60;{const l=game.maps.xaravgi.loot.find(q=>q.id==='xaravgi:7');const p=game.player;p.x=l.x;p.y=l.y+1;p.px=p.x*16;p.py=p.y*16;p.z=p.zFrom=l.h}step(1.2);0"); print(await g.E("quiet(90)")); await show(g,'stakeout')
        await g.E("game.player.z=game.player.zFrom=0;game.loadMap('home',1,4,'down');window.pickI=1;void game.runScript(()=>__SCRIPTS.obj_bed(game,null));0"); print(await g.E("quiet(90)")); await show(g,'-> ch7')
run(f)
