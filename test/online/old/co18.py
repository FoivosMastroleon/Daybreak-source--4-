# bad connections: how smooth is it, does it hold, do fights and scenes still work. python3 co18.py [smooth|play] 
from co10 import PUT,TO,BR,FIGHT
from co11 import meet2,answer,CAR,near
from net_h import *
P={'good':(20,5,0),'far':(110,40,.01),'wifi':(40,150,.05),'bad':(180,160,.12),'awful':(300,300,.25)}
async def line(L,p): ms,j,l=P[p]; [await w.E(f"window.__net={{ms:{ms},jit:{j},loss:{l},until:0}};0") for w in L]
MEAS="""(async(ms)=>{const o=[...game.coop.others.values()][0],R=[],t0=performance.now();let hold=0;while(performance.now()-t0<ms){await new Promise(r=>requestAnimationFrame?setTimeout(r,33):0);R.push([performance.now(),o.b.px,o.b.py,game.coop.stopped?1:0])}
let fr=0,ju=0,n=0,st=0;for(let i=1;i<R.length;i++){const dt=(R[i][0]-R[i-1][0])/1000,d=Math.hypot(R[i][1]-R[i-1][1],R[i][2]-R[i-1][2]);st+=R[i][3];if(d>40)continue;n++;if(d<.05)fr++;if(d/dt>190)ju++}return JSON.stringify({frozen:Math.round(100*fr/n)+'%',jumps:Math.round(100*ju/n)+'%',stopped:st,delay:o.clock.delay?Math.round(o.clock.delay*1000):140})})"""
async def f(b):
    H,G=await meet2(b); await H.E("game.runScript(()=>game.warp('xaravgi',22,24,'down'),'story');0"); await G.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0",15); await asyncio.sleep(2)
    for w in(H,G): await w.E("game.calmT=game.clock+9999;game.set('driveTut');game.set('driveTut2');game.set('seenAvenue');0")
    if len(sys.argv)<2 or sys.argv[1]=='smooth':
        for p in P:
            await line([H,G],p); await asyncio.sleep(3)
            # the host runs up and down
            await H.E("window.RR=setInterval(()=>{const p=game.player;const k=(performance.now()/1200|0)%2?'left':'right';for(const q of ['left','right'])__input.up(q);__input.down(k);__input.down('run')},50);0"); await asyncio.sleep(1); r=await G.E(MEAS+"(9000)"); await H.E("clearInterval(RR);for(const q of ['left','right','run'])__input.up(q);0"); await H.E(f"({PUT})(22,24,'down');0"); term=await G.E("game.coop.s.term"); print(f"{p:6}",r,'term',term,'host still',await H.E("game.coop.host"),'bytes/s',flush=True)
        return
    for p in sys.argv[2:] or ['far','wifi','bad']:
        await line([H,G],p); term=await G.E("game.coop.s.done.term"); print('----',p)
        for w,o in((G,H),(H,G)):
            m=await w.E("game.save.money"); mo=await o.E("game.save.money"); await w.E("window.Q=0;game.runScript(async()=>{game.reward(10);await game.say('One.','T');await game.say('Two.','T');game.set('sc_%s_%s');window.Q=1},'story');0"%(p,w.n)); t=await w.until("!!game.ui.say",8); await answer(w,8); t2=await o.until("!!game.flag('sc_%s_%s')"%(p,w.n),12); ok(f'{p}: a scene of the {"guest" if w is G else "host"} works',None not in(t,t2),[t,t2]); await asyncio.sleep(1.5); d=[await w.E("game.save.money")-m,await o.E("game.save.money")-mo]; ok('paid once each',d==[10,10],d)
        for w,o in((G,H),(H,G)):
            for x in(H,G): await x.E(f"({PUT})({22 if x is w else 23},24,'down');game.save.party[0].hp=999;game.save.party[0].level=14;0")
            await w.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['junkie',10],['junkie',10],['hooligan',10]],'TEST',50,[]);},'story');0"); t=await o.until("!!game.brawl",12); ok('the friend is in the fight',t is not None,t)
            for x in(H,G): await x.E(FIGHT)
            t=await w.until("window.R",70); await answer(w,10); t2=await o.until("game.scene==='world'",12); hit=await o.E("window.HITS||0"); ok(f'{p}: a fight of the {"guest" if w is G else "host"} is won',await w.E("window.R")=='win' and t2 is not None,[t,t2]); [await x.E("window.FT&&clearInterval(FT);for(const k of ['up','down','left','right','a'])__input.up(k);0") for x in(H,G)]; await asyncio.sleep(2)
        m='xaravgi' if await H.E("game.coop.mapId()")!='xaravgi' else 'avenue'
        await G.E(f"game.runScript(()=>game.warp('{m}',22,14,'down'),'story');0"); t=[await x.until(f"game.coop.mapId()==='{m}'&&game.fade===0",20) for x in(G,H)]; ok(f'{p}: they travel together',None not in t,t); await asyncio.sleep(1)
        ok(f'{p}: still the same host',await G.E("game.coop.s.done.term")==term and await H.E("game.coop.host"),[term,await G.E("game.coop.s.done.term")])
    # the line is dead for a while
    await line([H,G],'far')
    for secs in(2.5,4,9):
        term=await G.E("game.coop.s.done.term"); await asyncio.gather(*[x.E(f"window.__net.until=performance.now()+{secs*1000};0") for x in(H,G)]); st=0; t0=time.time()
        while time.time()-t0<secs+1: await asyncio.sleep(.1); st+=await G.E("game.coop.stopped?1:0")
        t=[await x.until("!game.coop.stopped",40) for x in(H,G)]; print(f'line dead for {secs} s: world stood still {st/10:.1f} s, back after',t,'host',[await x.E("game.coop.host") for x in(H,G)]); ok('they play on',None not in t and (await H.E("game.coop.host"))!=(await G.E("game.coop.host"))); await asyncio.sleep(3)
if __name__=='__main__': go(f)
