from bt import *
PRE="fl('metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','ch1Done','metGioni','o1Start','o1Ray','o1Done','tookBus','ch2Start','rentAssigned','rentKiosk','rentSouvlaki','rentCafe','rentDone','ch2Wheels','ch2WheelsDone','gunDone','sidedKormaz','ch2Done','o2Start','o2Book','o2Shop','o2Roof','o2Done','ch3Start','runnerCaught','petarJoined','ch3Done','momCar','momCarDone','o3Start','o3Talk','o3Done','ch4Start','ch4Deal','binoCar','binoCarDone','ch4Done','forestStart','forestDone','o4End','ch5Start','ch5Done','o5Start','o5String','o5Done','ch6Start','ch6Proof','ch6Card','ch6CardGot','hasDrive','beatMorello','o6Start','o6Done','ch7Start','ch7Ram','ch7Rammed','ch7Inside','beatAssault1');game.save.time=9*1440+22*60;game.save.party[0].level=16;game.heal();game.set('o5Need',25);"
WIN="""{const o=game.startBattle.bind(game);window.rs=window.rs||[];game.startBattle=async(...a)=>{T.push('BATTLE '+a[1]+' '+a[0].map(q=>q[0])+' map '+game.save.map);if(window.real&&a[1]==='KING JOHNNY'){const r=await o(...a);T.push('-> '+r);return r}return 'win'}};0"""
END=sys.argv[1] if len(sys.argv)>1 else '0'
async def f(g):
    await boot(g)
    await g.E(PRE+"game.loadMap('backroom',5,6,'up');0"); await g.E(WIN); await g.E("window.real=1;void game.runScript(()=>__SCRIPTS.finale(game,null));0")
    # stop when on the moon with the real fight up
    for k in range(40):
        s=await g.E("(async()=>{let n=0;while(n++<40){await W8();if(game.scene==='brawl')return 'brawl';if(game.ui.say){const t=(game.ui.say.who||'')+': '+game.ui.say.text;if(T[T.length-1]!==t)T.push(t);tap('a',.04)}step(.12,1/30)}return 'x'})()")
        if s=='brawl': break
    await show(g,'moon'); await g.E("step(1.5,1/30);0"); await g.shot('moonfight',2,True)
    print(await g.E("JSON.stringify(game.brawl.bodies.map(b=>[b.f.name,b.x|0,b.y|0,b.f.hp,b.max]))"),await g.E("[game.player.x,game.player.y,game.save.bag.moonglass].join()"))
    await g.E("for(const b of game.brawl.bodies)if(b.side==='foe')b.f.hp=1;0")
    r=await g.E("(async()=>{let n=0;while(game.scene==='brawl'&&n++<900){await W8();const b=game.brawl;if(!b)break;const me=b.bodies.find(q=>q.ctl==='p1'),f=b.bodies.find(q=>q.side==='foe'&&!q.gone);['up','down','left','right'].forEach(k=>__input.up(k));me.f.hp=me.max;if(f){const dx=f.x-me.x,dy=f.y-me.y;if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up');if(Math.hypot(dx,dy)<14)tap('a',.03)}step(.08,1/30)}['up','down','left','right'].forEach(k=>__input.up(k));return game.scene+' '+n})()"); print('fight',r)
    print(await g.E("quiet(60)")); await show(g,'after moon')
    print(await g.E("[game.save.wanted,game.flag('ch7Heat')].join()")); await g.E("game.save.wanted=0;0"); print(await g.E("quiet(20)")); await show(g,'cooled')
    await g.E("window.pickI=%s;game.loadMap('netcafe',6,5,'up');game.refreshNpcs();void game.runScript(()=>__SCRIPTS.giorgio(game,null));0"%END); print(await g.E("quiet(90)")); await show(g,'ending')
    print(await g.E("JSON.stringify(game.shopC())"))
run(f)
