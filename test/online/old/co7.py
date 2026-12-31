# two players finish chapter 1, taking turns: the story bot plays at one PC until it has done something, then at the other
from net_h import *
BOT=open('/home/claude/bot.js').read()
import re
PRE="""window.tap=(k,t)=>{__input.down(k);setTimeout(()=>__input.up(k),Math.max(40,t*1000))};window.step=()=>{};"""
# real time instead of simulated steps: the other PC lives in real time too
BOT=BOT.replace("const S=(t)=>{step(t,1/30);sim+=t};","const S=(t)=>{sim+=t;waitT+=t};let waitT=0;").replace("while(sim<maxSim){ await W8();","while(sim<maxSim){ if(waitT>0){await new Promise(r=>setTimeout(r,waitT*1000));waitT=0}else await W8(); if(window.botStop)break;")
async def f(b):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15); await asyncio.gather(A.E(SKIP),B.E(SKIP)); H,G=(A,B) if await A.E("game.coop.host") else (B,A); print('host',H.n)
    for w in(H,G): await w.E(PRE+BOT); await w.E("game.save.party[0].level=9;game.save.party[0].xp=729;0")
    F="JSON.stringify(Object.keys(game.coop.s.camp.shared.flags).filter(k=>game.coop.s.camp.shared.flags[k]).sort())"
    STORY=['metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','hasBag','ch1Done']; done=[]; t0=time.time(); turn=0; W=[G,H] if len(sys.argv)<3 else [G,G]
    while time.time()-t0<float(sys.argv[1]) and 'ch1Done' not in done:
        w=W[turn%2]; o=H if w is G else G; k=len(done); t1=time.time(); await w.E("window.botStop=false;window.log=[];window.BR=null;sbot(400).then(r=>BR=r);0")
        while time.time()-t1<110:
            await asyncio.sleep(.5); fl=json.loads(await w.E(F)); new=[s for s in STORY if s in fl and s not in done]
            if new: done+=new; break
            if await w.E("BR"): break
        await w.E("window.botStop=true;0"); idle=await w.until("!game.busy&&!game.ui.active&&game.scene==='world'&&!game.cine",40) if new else None
        if new and idle is None:
            await w.E(SKIP)
        t=await o.until("(()=>{const f=game.coop.s.camp.shared.flags;return "+'&&'.join('f.'+s for s in done if s!='hasBag')+"})()",12) if done else 0
        m=[await q.E("[game.coop.mapId(),game.save.money,game.save.party[0].level,game.save.party.map(f=>f.name).join('+'),!!game.coop.lock,game.coop.s.done.rev,game.busy].join()") for q in(w,o)]
        ok(f"{'guest' if w is G else 'host '} {w.n}: {' '.join(new) or 'nothing'}",bool(new) and t is not None,f"{time.time()-t1:.0f} s, seen by the other after {t} s | {m} {'' if new else await w.E('JSON.stringify([BR,log.slice(-3),game.coop.mapId(),game.player.x,game.player.y,game.flag(chr=String(`obj`)),game.ui.toasts.map(t=>t.text)])')}")
        if not new: await w.shot('c7_stuck',4)
        turn+=1
    ok('chapter 1 finished together','ch1Done' in done,f'{time.time()-t0:.0f} s'); await asyncio.sleep(4)
    c=[json.loads(await w.E("JSON.stringify([game.coop.s.camp.shared.flags,game.coop.s.camp.players])")) for w in(H,G)]
    d=[k for k in set(c[0][0])|set(c[1][0]) if c[0][0].get(k)!=c[1][0].get(k)]; ok('the same story on both PCs',not d,d[:8]); P=[{k:(p['money'],p['respect'],p['gearBag'] if 'gearBag' in p else None,len(p['party'])) for k,p in x[1].items()} for x in c]; ok('the same profiles on both PCs',P[0]==P[1],P[0])
    if len(sys.argv)>3: json.dump(await H.E("JSON.parse(JSON.stringify(game.coop.s.camp))"),open('/tmp/ch1.json','w'))
go(f)
