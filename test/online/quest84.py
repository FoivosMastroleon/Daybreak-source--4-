# both new places in pictures
import sys
from strip import *
tag=sys.argv[1]; want=sys.argv[2:]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); L=[]
    async def s(n,js,fr=2):
        if want and n not in want: 
            await E("(async()=>{"+js+"})().catch(e=>String(e))"); return
        r=await E("(async()=>{"+js+"})().catch(e=>String(e))"); 
        if r: P(n+' '+str(r)[:300])
        await g.shot(f'a_{n}_{tag}',fr,hud=True); L.append(n)
    await g.go('xaravgi',17,22,15); P(await E("JSON.stringify(['rastaman','auntie','raB0'].map(i=>__rasta.at(game,'harbor',i)).concat(__rasta.RACK.map(r=>__rasta.at(game,r.map,r.id)),[__rasta.at(game,'mountain','mouth'),__rasta.at(game,'mountain','madhippy')]))"))
    await s('beach',"game.set('ch2Start');const q=__rasta.at(game,'harbor','rastaman');await game.warp;void game.runScript(()=>game.warp('harbor',q.x+1,q.y+2,'up'));await st(3)")
    await s('beachtalk',"void game.runScript(()=>game.say('One plant. Eleven years. She has opinions about bass.','Rastaman'));await st(3.2)",4)
    await E("(async()=>{for(let i=0;i<8&&(game.ui.active||game.busy);i++){tap('a',.05);await st(.3)}})()")
    await s('nimbus',"game.set('raBoss');game.refreshNpcs();await st(.5)")
    await s('leaf',"game.set('raGo');game.set('raBoss',false);const q=__rasta.at(game,'mountain','gl3');void game.runScript(()=>game.warp('mountain',q.x,q.y+2,'up'));await st(3)")
    await s('camp',"void game.runScript(()=>game.warp('mountain',40,46,'up'));await st(3)")
    await s('mouth',"void game.runScript(()=>game.warp('mountain',41,36,'up'));await st(3)")
    await s('cave0',"game.set('trIn');__dev.run(game,'cave');await st(3)",3)
    await s('cave1',"game.set('trD',1);const p=game.player;p.x=p.fx=14;p.y=p.fy=13;p.px=14*16;p.py=13*16;await st(1.2)",3)
    await s('cave3',"game.set('trD',3);await st(2)",10)
    await s('cavetalk',"game.player.x=game.player.fx=16;game.player.y=game.player.fy=10;game.player.px=256;game.player.py=160;await st(.4);void game.runScript(()=>game.say('It is being an umbrella. It only does that for people it wants to keep dry.','Mad Hippy'));await st(3)",4)
    await E("(async()=>{for(let i=0;i<8&&(game.ui.active||game.busy);i++){tap('a',.05);await st(.3)}})()")
    await s('dance',"game.set('trD',2);void game.runScript(async()=>{const p=game.player;p.x=p.fx=14;p.y=p.fy=11;p.px=224;p.py=176;await __trance.dance(game,2)});await new Promise(r=>setTimeout(r,2600));await st(.2)",3)
    P(L)
run(f)
