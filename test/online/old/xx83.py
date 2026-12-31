# the rarer pieces: emote wheel, a boss, a timer, hiding, controller set-up, loading, tips, the car
import sys
from strip import *
tag=sys.argv[1]
F="game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,450));"
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,20.4)
    async def s(n,js):
        r=await E("(async()=>{"+js+";"+F+"})().catch(e=>String(e))")
        if r: P(n+' '+str(r)[:200])
        await g.shot(f'u_{n}_{tag}',1,hud=True)
    await s('emo',"const w=__emo.W;__emo.open(game);w.on=true;w.sticky=true;w.k=1;w.sel=2;await st(.6);for(let i=0;i<14;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,5))}")
    await E("(async()=>{tap('b',.05);await st(.5)})()")
    await s('watch',"game.watch={t:14,max:30,label:'Get to the kiosk'};await st(.1)")
    await s('hide',"game.watch=null;game.hiding=true;await st(.1)"); await E("game.hiding=false;0")
    await s('w_set',"void game.runScript(()=>game.openPause('settings'));await st(.4);game.pause.idx.settings=8;await st(.2)")
    await E("(async()=>{for(let i=0;i<10&&(game.ui.active||game.pause);i++){tap('b',.05);await st(.3)}})()")
    await s('boss',"game.save.money+=75;void game.runScript(()=>game.startBattle([['thug',5],['chelo',12]],undefined,0,[],{}));for(let i=0;i<60&&!game.brawl;i++)await st(.1);await st(1.4);return game.brawl?game.brawl.bodies.map(b=>b.arch).join():'none'")
run(f)
