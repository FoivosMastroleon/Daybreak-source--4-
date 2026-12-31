from bt import *
BASE="fl('metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','ch1Done','o1Start','o1Ray','o1Done','tookBus','ch2Start','rentAssigned','rentKiosk','rentSouvlaki','rentCafe','rentDone','hasGun','ch2Wheels','seenAvenue','driveTut','driveTut2');game.save.party[0].level=12;game.save.time=5*1440+12*60;"
async def f(g):
    await boot(g); await g.E(BASE+"game.loadMap('avenue',28,18,'down');step(.5);0"); print(await g.E("Object.values(game.worlds).flatMap(w=>w.vehicles).map(v=>v.kind+':'+v.tag).join()")); await g.E("window.tpl=Object.values(game.worlds).flatMap(w=>w.vehicles).find(v=>v.kind==='car');0")
    ob="[game.flag('obj'),!!game.drive,game.save.map].join(' | ')"
    # 1 park a car across from the clubhouse
    await g.E("game.loadMap('kormazSt',RM.x('kormazSt',5),RM.y('kormazSt',9),'down');step(.5);window.car=(x,y,tag)=>{const s=window.tpl;const v=Object.assign(Object.create(Object.getPrototypeOf(s)),JSON.parse(JSON.stringify(s,(k,q)=>k==='rider'||k==='ai'||k==='cv'?undefined:q)));v.x=x;v.y=y;v.tag=tag;v.speed=0;v.ai=undefined;v.rider=null;game.world.vehicles.push(v);game.enterVehicle?game.enterVehicle(v):(game.drive=v);return 1};0")
    print(await g.E("Object.getOwnPropertyNames(Object.getPrototypeOf(game)).filter(k=>/ehicle|drive/i.test(k)).join()"))
    await g.E("car(RM.px('kormazSt',5.5*16),RM.py('kormazSt',8*16));step(.6);0"); print('in car',await g.E(ob)); await g.E("tap('b',.05);tap('a',.05);step(.5);0"); print(await g.E("quiet(30)")); await show(g,'parked')
    # 2 the Fiat
    await g.E("game.drive=null;fl('ch2WheelsDone','gunDone','ch2Done','o2Start','o2Done','ch3Start','runnerCaught','petarJoined','ch3Done','momCar','momCarFree');game.set('hasGun',false);game.loadMap('petarSt',8,9,'down');step(.3);car(8*16,9*16,'momcar');step(.5);0"); print(await g.E("quiet(20)")); await show(g,'Fiat')
    # 3 the green car
    await g.E("game.drive=null;game.player.hidden=false;fl('momCarDone','o3Start','o3Talk','o3Done','ch4Start','ch4Deal','binoCar');game.set('call',null);game.loadMap('avenue',28,18,'down');step(.3);car(RM.px('avenue',28*16),RM.py('avenue',20.5*16),'binocar');step(.5);0"); print(await g.E("quiet(20)")); await show(g,'green car')
    # 4 tail
    await g.E("game.drive=null;game.player.hidden=false;fl('binoCarDone','ch4Done','forestStart','forestDone','o4End','ch5Start','beatPanaz1','beatPanaz2','beatPanaz3','ch5Tail');game.loadMap('avenue',4,13,'down');step(.3);void game.runScript(()=>__SCRIPTS.onEnter(game,null));step(.5);car(RM.px('avenue',3*16)+90,RM.py('avenue',13*16),'x');0")
    r=await g.E("(async()=>{let n=0,s='';while(n++<700&&!game.flag('ch5Tailed')){await W8();const v=game.world.vehicles.find(q=>q.tag==='nio');if(!v||!game.drive){s='gone '+!!v+!!game.drive;if(game.ui.say){tap('a',.04)}if(game.ui.choice){tap('a',.04)}step(.2,1/30);if(n>690)break;continue}const d=game.drive;d.x=v.x-95;d.y=v.y;d.speed=v.speed;step(.12,1/30)}return n+' '+s+' '+(game.watch?game.watch.label:'')})()"); print(r); print(await g.E("quiet(20)")); await show(g,'tail')
    # 5 courier
    await g.E("game.drive=null;game.player.hidden=false;game.watch=null;fl('ch5Done','o5Start','o5String','o5Done','ch6Start','ch6Proof','ch6Card');game.loadMap('avenue',14,8,'down');step(.3);void game.runScript(()=>__SCRIPTS.onEnter(game,null));step(.5);0"); print(await g.E("[game.watch&&game.watch.label,JSON.stringify(game.guideTile())].join()"))
    r=await g.E("(async()=>{let n=0;const L=[];while(n++<300&&!game.flag('ch6CardGot')){await W8();const c=game.world.vehicles.find(q=>q.tag==='courier');if(!c)break;if(!L.length||L[L.length-1]!==(game.watch&&game.watch.label))L.push(game.watch&&game.watch.label);if(!game.drive)car(c.x+(n<20?50:0),c.y+(n<20?20:0),'x');else if(n>40){game.drive.x=c.x-14;game.drive.y=c.y}step(.12,1/30)}return n+' '+L.join(' > ')})()"); print(r); print(await g.E("quiet(20)")); await show(g,'courier')
    # 6 ram
    await g.E("game.drive=null;game.player.hidden=false;game.watch=null;fl('hasDrive','beatMorello','o6Start','o6Done','ch7Start','ch7Ram');game.loadMap('xaravgi',30,17,'down');step(.3);car(RM.px('xaravgi',28*16+8),RM.py('xaravgi',15*16+8)+20,'x');game.drive.speed=90;step(.1);0"); print(await g.E("quiet(20)")); await show(g,'ram')
run(f)
