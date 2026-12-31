from mt_h import *
import sys
async def f(g):
    await setup(g); want=sys.argv[1:]
    await g.go('xaravgi',17,22,16); await g.E("game.set('driveTut');game.set('driveTut2');game.save.money=1240;game.save.gearBag={leather:1,crewhood:1,bomber:1,crowbar:1};const L=game.save.party[0];game.save.party.push({...JSON.parse(JSON.stringify(L)),arch:'hooligan',name:'TANK',level:7,gear:{}});game.placeFollower();0")
    async def s(n,js,k=2):
        if want and n not in want: return
        try: r=await asyncio.wait_for(g.E("(async()=>{"+js+"})()"),90)
        except Exception as e: r='FAIL '+str(e)[:200]
        P(n+' '+str(r)); await g.shot(n,k,True)
    await s('x_shop',"void game.runScript(()=>game.shopGear(Object.keys(game.save.gearBag).concat(['tracksuit','puffer']),'Tailor'));step(.6);return game.ui.choice&&game.ui.choice.opts.join()",4)
    await s('x_gear',"for(let i=0;i<8&&(game.ui.active||game.busy);i++){tap('b');step(.3);await W8()}void game.runScript(()=>game.openPause('items'));await W8();step(.3);tap('x');step(.4);return game.pause.inv.tab",3)
    await s('x_crew',"game.pause.go('crew');game.pause.idx.crew=1;step(.4)",3)
    await s('x_crewpick',"tap('a');await W8();step(.4);return game.ui.choice&&game.ui.choice.opts.join()",2)
    await s('x_equip',"tap('a');await W8();step(.4);await W8();return game.ui.choice&&game.ui.choice.opts.join()",2)
    await s('x_songs',"for(let i=0;i<3;i++){tap('b');await W8();step(.2)}if(!game.pause)void game.runScript(()=>game.openPause('settings'));else game.pause.go('settings');step(.2);game.pause.idx.settings=2;tap('a');await W8();step(.3);await W8();return game.ui.choice&&game.ui.choice.opts.join()",2)
    await s('x_two',"tap('b');await W8();step(.2);game.pause.go('controls');game.pause.idx.controls=2;step(.3)",2)
    await s('x_ctlfight',"game.pause.idx.controls=1;game.pause.page=2;step(.3)",2)
    await s('x_watch',"game.pause.close();await W8();step(.6);game.watch={label:'Deliver',t:20,max:40,onDone:async()=>{}};game.save.party[0].hp=14;step(.1);return game.busy",3)
    await s('x_arena',"game.watch=null;for(let i=0;i<10&&game.busy;i++){tap('b');await W8();step(.2)}game.save.party[0].hp=80;void game.runScript(()=>game.startBattle([['kormaz',6],['thug',5]],undefined,0,[]));step(1.6);return game.scene",3)
run(f)
