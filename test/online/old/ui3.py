from mt_h import *
import sys
async def f(g):
    await setup(g); want=sys.argv[1:]
    await g.go('xaravgi',22,20,16); await g.E("game.set('driveTut');game.set('driveTut2');game.save.party[0].gear={outfit:'leather',acc:'',shoes:''};game.save.money=1240;game.ui.objK=0;game.ui.objT=0;window.nob=()=>{for(const e of game.world.ents)if(Math.hypot(e.px-game.player.px,e.py-game.player.py)<40)e.hidden=true};0")
    async def s(n,js,k=2):
        if want and n not in want: return
        try: r=await asyncio.wait_for(g.E("(async()=>{"+js+"})()"),60)
        except Exception as e: r='FAIL '+str(e)[:200]
        P(n+' '+str(r)); await g.shot(n,k,True)
    await s('v_warm',"step(.2)",48)
    await s('v_wheel',"__emo.open(game);__emo.W.sel=1;__emo.W.moved=false;__emo.W.sticky=true;step(.4);return __emo.W.on",2)
    await s('v_wheel2',"__emo.W.page=1;__emo.W.sel=4;step(.2)",2)
    await s('v_finger',"__emo.W.on=false;__emo.W.k=0;nob();const e=game.world.ents.find(q=>q.def&&q.def.ped!==undefined&&!/kid|teen/.test(q.def.look));e.hidden=false;e.seat=null;e.busy=false;e.moving=false;e.x=24;e.y=21;e.px=24*16;e.py=21*16;at(22,21,'right');__emo.play(game,__emo.EMOTES[0][1]);for(let i=0;i<20;i++)step(.033);game.player.emote.t=.7",8)
    await s('v_dance',"game.busy=false;await quiet(20);nob();at(22,22,'down');__emo.play(game,__emo.EMOTES[1][0]);step(1.2)",8)
    await s('v_push',"at(22,22,'down');nob();__emo.play(game,__emo.EMOTES[1][5]);step(1.6)",10)
    await s('v_stars',"game.player.emote=null;game.wanted=3;game.ui.toast('STREET NAME +1');game.ui.toast('YOU FOUND $12');game.ui.location('DAYBREAK SQUARE');game.drugT.lsd=30;step(.7)",3)
    await s('v_banner',"game.drugT.lsd=0;game.wanted=0;game.ui.loc=null;game.ui.toasts=[];game.ui.chapter('CHAPTER 3','The Other Pinky');step(1)",2)
    await s('v_car',"game.ui.banner=null;const v=game.world.vehicles.find(v=>v.kind==='car');game.player.px=v.x;game.player.py=v.y;game.enterVehicle?await Promise.race([game.enterVehicle(v),W8()]):0;step(.6);await quiet(5);__input.down('right');step(1.4);const k=game.drive&&game.drive.speed;__input.up('right');return k",3)
    await s('v_bark',"if(game.drive)game.drive.speed=0;step(.5);game.ui.bark('Honey Bob','The police came by. I said you are a good boy, honey.');step(.6)",2)
    await s('v_fight',"game.exitVehicle&&game.drive&&game.exitVehicle();step(1);game.busy=false;at(22,20,'right');void game.runScript(()=>game.startBattle([['thug',3],['hooligan',4]],undefined,0,[],{street:true}));step(1.2);return game.scene",3)
    await s('v_title',"game.brawl=null;game.scene='world';game.busy=false;game.goTitle();step(1.5)",3)
run(f)
