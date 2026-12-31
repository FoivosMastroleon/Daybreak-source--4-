from mt_h import *
import sys
async def f(g):
    await setup(g); want=sys.argv[1:]
    await g.go('xaravgi',24,24,16); await g.E("game.set('driveTut');game.set('driveTut2');game.save.party[0].gear={outfit:'leather',acc:'',shoes:''};game.save.money=1240;game.ui.objK=0;game.ui.objT=0;window.nob=()=>{for(const e of game.world.ents)if(Math.hypot(e.px-game.player.px,e.py-game.player.py)<40)e.hidden=true};0")
    # find an open spot
    P(await g.E("(()=>{const w=game.world;for(let y=14;y<30;y++)for(let x=16;x<30;x++){let ok=1;for(let j=-2;j<=2;j++)for(let i=-3;i<=3;i++)if(w.blocked(x+i,y+j,game.player))ok=0;if(ok){window.SX=x;window.SY=y;return x+','+y}}return 'no'})()"))
    async def s(n,js,k=2):
        if want and n not in want and n!='w_warm': return
        try: r=await asyncio.wait_for(g.E("(async()=>{"+js+"})()"),60)
        except Exception as e: r='FAIL '+str(e)[:200]
        P(n+' '+str(r)); await g.shot(n,k,True)
    await s('w_warm',"at(SX,SY,'down');step(.2)",48)
    for i,(n,pg,ix,t) in enumerate([('wave',0,0,.6),('finger',0,1,.8),('laugh',0,3,1),('clap',0,4,.7),('shrug',0,5,.6),('facepalm',0,6,1),('salute',0,7,1),('twostep',1,0,1.1),('robot',1,1,1.3),('bow',1,3,.9),('flex',1,4,1),('pushup',1,5,1.6),('sit',1,6,1.4),('lotus',1,7,1.6)]):
        await s('w_'+n,f"game.busy=false;game.player.emote=null;at(SX,SY,'down');nob();__emo.play(game,{{...__emo.EMOTES[{pg}][{ix}],face:'cam',at:99}});for(let q=0;q<{t};q+=.033)game.player.emote&&(game.player.emote.t+=.033)",9)
    await s('w_wheel',"game.player.emote=null;__emo.open(game);__emo.W.sel=1;__emo.W.sticky=true;step(.4)",2)
    await s('w_wheel2',"__emo.W.page=1;__emo.W.sel=0;step(.2)",2)
    await s('w_stars',"__emo.W.on=false;step(.4);game.addWanted(3);step(.4);game.ui.toasts=[];return game.wanted",2)
    await s('w_title',"game.goTitle();step(1.6)",3)
run(f)
