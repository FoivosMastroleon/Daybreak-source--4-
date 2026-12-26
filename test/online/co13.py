# the host leaves in the middle of something
from co10 import PUT,TO,BR,FIGHT
from co11 import answer,CAR,near
from net_h import *
async def three(b):
    A,B,C=await asyncio.gather(*[game(b,n) for n in('Ann','Bob','Cid')])
    for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cid',5)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await click(C,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await asyncio.sleep(.5); await meet(A,C); await A.until("__lobby.guys.size===2",20); await click(A,'Start with these 3'); await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",20) for w in(A,B,C)]); await asyncio.gather(*[w.E(SKIP) for w in(A,B,C)])
    H=[w for w in(A,B,C) if await w.E("game.coop.host")][0]; G,K=[w for w in(A,B,C) if w is not H]
    for w in(G,K): await w.until("[...game.coop.others.keys()].every(i=>game.coop.s.net.how(i)==='direct')",25)
    for w in(A,B,C): await w.E("game.set('driveTut');game.set('driveTut2');game.set('seenAvenue');game.save.party[0].level=14;game.save.party[0].xp=2744;game.save.party[0].hp=170;0")
    return H,G,K
ST="JSON.stringify([game.coop.host,game.coop.stopped,game.coop.mapId(),game.scene,game.busy,game.world.ents.filter(e=>!e.hidden).length,game.world.activeCars().length,game.world.vehicles.length,Math.floor(game.save.time)])"
async def go_to(L,m,x,y): 
    await warp_all(m,x,y)   # (everybody goes on his own now)
    [await w.until(f"game.coop.mapId()==='{m}'&&game.fade===0&&!game.busy",15) for w in L]; await asyncio.sleep(2)
async def leaves(H,L,how):
    T0=time.time()
    if how=='close': await H.pg.close(run_before_unload=False)
    elif how=='menu': await H.E("game.runScript(()=>game.exitTitle({close(){}}));0"); await H.until("!!game.ui.choice",4); await H.E("game.ui.choice.idx=0;__input.down('a');0"); await asyncio.sleep(.1); await H.E("__input.up('a')")
    else: await H.pg.goto('about:blank')
    while time.time()-T0<25:
        a=[await w.E("!!game.coop&&!game.coop.stopped&&game.coop.s.online().length===2&&(game.coop.host||game.coop.s.hostId!==null)") for w in L]; h=[await w.E("game.coop.host") for w in L]
        if all(a) and any(h) and time.time()-T0>.8: break
        await asyncio.sleep(.1)
    return round(time.time()-T0,1)
async def alive(L,name):
    """the street lives on both screens and both see the same"""
    await asyncio.sleep(2.5); s=[json.loads(await w.E(ST)) for w in L]; p=[await w.E("JSON.stringify(Object.fromEntries(game.world.ents.filter(e=>!e.hidden).map(e=>[e.id,[Math.round(e.px),Math.round(e.py)]])))") for w in L]; await asyncio.sleep(3); q=[await w.E("JSON.stringify(Object.fromEntries(game.world.ents.filter(e=>!e.hidden).map(e=>[e.id,[Math.round(e.px),Math.round(e.py)]])))") for w in L]
    mv=[sum(1 for k,v in json.loads(b_).items() if json.loads(a).get(k) not in (None,v)) for a,b_ in zip(p,q)]; c0=[await w.E("game.clock") for w in L]; await asyncio.sleep(.7); c1=[await w.E("game.clock") for w in L]
    ok(name,s[0][2]==s[1][2] and not s[0][1] and not s[1][1] and abs(s[0][5]-s[1][5])<4 and (all(m>0 for m in mv) or s[0][2]=='home') and all(b_>a for a,b_ in zip(c0,c1)) and abs(s[0][8]-s[1][8])<4,[s,'moving',mv]); return s
async def fight(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); print('---- a fight, the host leaves:',how)
    await G.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['junkie',14],['junkie',14],['hooligan',14],['hooligan',14]],'TEST',50,[]);},'story');0"); [await w.until("!!game.brawl",10) for w in(G,H,K)]; await asyncio.sleep(1); t0=await G.E("Math.floor(game.save.time)"); t=await leaves(H,[G,K],how); print('new host after',t,'s:',G.n if await G.E("game.coop.host") else K.n); await asyncio.sleep(1); q=[await w.E("!!game.brawl") for w in(G,K)]; ok('the fight goes on for the two who are left',q==[True,True],q); t1=await G.E("Math.floor(game.save.time)"); ok('the clock did not jump',0<=t1-t0<25,[t0,t1])
    for w in(G,K): await w.E(FIGHT)
    t=await G.until("window.R",90); await answer(G,12); await K.until("game.scene==='world'",8); ok('and is won',await G.E("window.R")=='win',t); await alive([G,K],'the street lives after it')
async def drive(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'avenue',30,14); print('---- the host drives with a passenger, another one drives too; the host leaves:',how)
    ids=json.loads(await H.E("JSON.stringify(game.world.vehicles.filter(v=>v.kind==='car'&&!v.tag&&!v.ai&&!v.police).map(v=>v.id))")); 
    for w,v in((H,ids[0]),(K,ids[1])): await near(w,v); await w.E("game.interact();0"); await w.until("!!game.ui.choice||!!game.drive",5); await answer(w,14); print(w.n,'drives',await w.E(CAR))
    await asyncio.sleep(1); print(await near(G,ids[0])); await G.E("game.interact();0"); await asyncio.sleep(.5); ok('passenger in, second car driven',await G.E("!!game.riding") and await H.E("game.world.vehicles.some(v=>v.by)")); await K.E("__input.down('right')"); await asyncio.sleep(1); await H.E("game.addWanted(2.5);0"); await asyncio.sleep(4)
    t=await leaves(H,[G,K],how); print('new host after',t,'s:',G.n if await G.E("game.coop.host") else K.n); await asyncio.sleep(1.5); await K.E("__input.up('right')"); a=await K.E(CAR); print('K',await K.E("[!!game.drive,game.busy,game.ui.say&&game.ui.say.text,game.coop.mapId()].join()")); a=a or [0,0,0]; g=await G.E(f"(()=>{{const v=game.world.vehicles.find(v=>v.id==={a and a[0]});return v&&[v.id,Math.round(v.x),Math.round(v.y)]}})()"); ok('the other driver keeps his car, on both screens',bool(a) and bool(g) and abs(a[1]-g[1])+abs(a[2]-g[2])<26,[a,g]); ok('the passenger stands next to the empty car',await G.E("!game.riding&&!game.player.hidden"),await G.E("[game.player.x,game.player.y].join()"))
    x0=await K.E(CAR); await K.E("__input.down('left')"); await asyncio.sleep(1.5); await K.E("__input.up('left')"); await asyncio.sleep(.6); x1=await K.E(CAR); g=await G.E(f"(()=>{{const v=game.world.vehicles.find(v=>v.id==={x1[0]});return v&&[v.id,Math.round(v.x),Math.round(v.y)]}})()"); print('drove',x0,x1,g); await alive([G,K],'the avenue lives'); print('police',await G.E("[game.wanted.toFixed(1),game.world.ents.filter(e=>e.id.startsWith('cop')).length,game.world.vehicles.filter(v=>v.pursuit).length].join()"),await K.E("[game.wanted.toFixed(1),game.world.ents.filter(e=>e.id.startsWith('cop')&&!e.hidden).length].join()"))
    # and the empty car can be taken
    for w in(G,K): await w.E("game.save.wanted=0;0")
    print('before',[await x.E("[game.busy,game.scene,!!game.coop.lock,game.ui.say&&game.ui.say.text].join()") for x in(G,K)])
    for x in(G,K):
        await x.E(FIGHT)
        for _ in range(25):
            if not await x.E("game.busy||game.scene!=='world'"): break
            await answer(x,4); await asyncio.sleep(.8)
    await asyncio.sleep(1)
    v=await near(G,ids[0]); await G.E("game.interact();0"); await asyncio.sleep(.8); await answer(G,12); print('G',await G.E("JSON.stringify([game.busy,game.scene,game.hint,game.ui.say&&game.ui.say.text,game.ui.choice&&game.ui.choice.opts,game.player.x,game.player.y,!!game.coop.lock,game.coop.leaving,game.fade,game.world.vehicles.filter(v=>v.id==="+str(ids[0])+").map(v=>[v.x,v.y,v.by,v.who,v.tag,v.stolen]),game.wanted])")); ok('the empty car can be driven',await G.until("!!game.drive",6) is not None,[v,await G.E(TO)])
async def calm(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); print('---- nothing special, the host leaves:',how); await alive([H,G],'before'); t=await leaves(H,[G,K],how); print('new host after',t); await alive([G,K],'after'); await asyncio.sleep(10); await alive([G,K],'a bit later')
async def scene(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); print('---- the host is in a scene of his own, a friend runs after somebody:',how)
    await H.E("(()=>{const e=game.world.ents.find(q=>q.id==='mom'&&!q.hidden)||game.world.ents.find(q=>!q.hidden&&q.def.script&&!q.def.trainer);game.runScript(async()=>{game.set('halfDone');game.reward(70);await game.say('This is going to be lost.','TEST');game.set('allDone')},'story',e)})()"); await asyncio.sleep(1.5); m=await K.E("game.save.money")
    t=await leaves(H,[G,K],how); print('new host after',t,'s'); await asyncio.sleep(2); q=[await w.E("[!!game.flag('halfDone'),!!game.coop.lock,game.busy].join()") for w in(G,K)]; ok('what the host only half did never happened',q==['false,false,false']*2,q); await alive([G,K],'the square lives')
    await K.E("game.runScript(async()=>{await game.say('Mine.','TEST');game.set('cidDone')},'story');0"); await asyncio.sleep(.5); await answer(K,5); await asyncio.sleep(2.5); ok('the next scene works and is saved',await G.E("!!game.flag('cidDone')")); r=[await w.E("game.coop.s.done.rev") for w in(G,K)]; print('saves',r)
    # travel right after
    await go_to([K,G],'panorama',22,24); await alive([G,K],'and they travel on')
SCENE="game.runScript(async()=>{const m=game.world.ents.find(q=>!q.hidden&&q.def.script&&!q.def.trainer&&!q.def.roam);window.M=m&&m.id;game.set('half_%s');game.reward(70);await game.say('One.','TEST');game.set('mid_%s');await game.say('Two.','TEST');game.set('end_%s')},'story',game.world.ents.find(q=>!q.hidden&&q.def.script&&!q.def.trainer&&!q.def.roam));0"
def SC(n): return SCENE%(n,n,n)
FL="['half_','mid_','end_'].map(k=>!!game.flag(k+'%s')).join()"
async def talk(b,how):
    # a friend is in a scene when the host leaves; first the one who becomes host, then (another group) the other one
    for turn in(0,1):
        H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); w=(G,K)[turn]; o=(K,G)[turn]; print('----',w.n,'is in a scene, the host leaves:',how); m0=await w.E("game.save.money"); mo=await o.E("game.save.money"); await w.E(SC('x')); await w.until("!!game.ui.say",5); await asyncio.sleep(1.5); print('here',await w.E(FL%'x'),'there',await o.E(FL%'x'))
        t=await leaves(H,[G,K],how); print('new host after',t,[x.n for x in(G,K) if await x.E("game.coop.host")]); await asyncio.sleep(1.5); ok('he is still in it, the lock is his',await w.E("!!game.ui.say&&game.coop.talking") and await G.E("game.coop.lock&&game.coop.nameOf(game.coop.lock.who)")==w.n)
        await o.E("window.Q=0;game.runScript(async()=>{window.Q=1},'story');0"); await asyncio.sleep(.8); ok('nobody else may start one',await o.E("window.Q")==0); await answer(w,10); await asyncio.sleep(2); q=[await x.E(FL%'x') for x in(G,K)]; ok('he finishes it and everybody has it',q==['true,true,true']*2,q); ok('and the money once each',await w.E("game.save.money")==m0+70 and await o.E("game.save.money")==mo+70,[await w.E("game.save.money")-m0,await o.E("game.save.money")-mo]); a=[await x.E("game.world.ents.filter(e=>e.busy).length") for x in(G,K)]; ok('nobody is left standing there',a==[0,0],a); await alive([G,K],'the square lives')
        for x in(G,K): await x.pg.close()
FREEZE="(()=>{setTimeout(()=>{const t=performance.now();while(performance.now()-t<%d);},50)})()"
async def freeze(b,how):
    # a PC hangs for 9 seconds and comes back
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24)
    if how=='guest':
        print('---- a friend hangs in the middle of a scene'); m0=await K.E("game.save.money"); g0=await G.E("game.save.money"); await K.E(SC('y')); await K.until("!!game.ui.say",5); await asyncio.sleep(1); await K.pg.evaluate(FREEZE%9000); await asyncio.sleep(7); ok('the others go on without him',await H.E("!game.coop.stopped&&!game.coop.lock&&!game.flag('half_y')"),await H.E(FL%'y')); await H.E("game.runScript(async()=>{game.set('others')},'story');0"); await asyncio.sleep(5); ok('he is back, his scene starts over',await K.E("!game.coop.stopped&&!game.busy&&!game.ui.say&&!game.flag('half_y')&&!!game.flag('others')"),await K.E(ST)); d=[await K.E("game.save.money")-m0,await G.E("game.save.money")-g0]; ok('nobody was paid for it',d==[0,0],d); await alive([H,K],'and sees the same street'); await K.E(SC('y')); await K.until("!!game.ui.say",5); await answer(K,8); await asyncio.sleep(1.5); ok('and can play it again',await H.E(FL%'y')=='true,true,true'); d=[await K.E("game.save.money")-m0,await G.E("game.save.money")-g0]; ok('paid once each',d==[70,70],d); return
    print('---- the host hangs:',how); 
    if how=='scene': await H.E(SC('z')); await H.until("!!game.ui.say",5); await asyncio.sleep(1)
    if how=='drive':
        ids=json.loads(await H.E("JSON.stringify(game.world.vehicles.filter(v=>v.kind==='car'&&!v.tag&&!v.ai&&!v.police).map(v=>v.id))")); await near(H,ids[0]); await H.E("game.interact();0"); await H.until("!!game.ui.choice||!!game.drive",5); await answer(H,14); print('drives',await H.E(CAR))
    if how=='fight': await H.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['junkie',14],['junkie',14],['hooligan',14],['hooligan',14]],'TEST',50,[]);},'story');0"); await H.until("!!game.brawl",10); await asyncio.sleep(1)
    t0=time.time(); await H.pg.evaluate(FREEZE%10000)
    while time.time()-t0<9.5 and not await G.E("game.coop.host&&!game.coop.stopped"): await asyncio.sleep(.2)
    print('new host after',round(time.time()-t0,1)); await G.E("game.runScript(async()=>{game.set('others')},'story');0"); await asyncio.sleep(max(0,13-(time.time()-t0))); ok('the old host is a guest now',await H.E("game.coop.guest&&!game.coop.stopped"),await H.E(ST)); ok('and has what happened meanwhile',await H.E("!!game.flag('others')"))
    if how=='scene': q=[await x.E(FL%'z') for x in(H,G,K)]; ok('his scene never happened',q==['false,false,false']*3 and await H.E("!game.busy&&!game.ui.say"),q)
    if how=='drive': c=await H.E(CAR); await H.E("__input.down('up')"); await asyncio.sleep(1); await H.E("__input.up('up')"); await asyncio.sleep(.6); c=await H.E(CAR); g=[await x.E(f"(()=>{{const v=game.world.vehicles.filter(v=>v.id==={c and c[0]});return v.map(v=>[Math.round(v.x),Math.round(v.y)])}})()") for x in(G,K)]; ok('he still drives, and the others see it',bool(c) and all(len(q)==1 and abs(q[0][0]-c[1])+abs(q[0][1]-c[2])<10 for q in g),[c,g])
    if how=='fight': ok('his fight never happened',await H.E("!game.busy&&game.scene==='world'&&!game.brawl&&!window.R"))
    await alive([G,H],'they see the same street')
TL="JSON.stringify([game.watch&&game.watch.label,game.world.vehicles.filter(v=>v.tag==='nio').length,game.busy])"
async def tail(b,how):
    # the player who does a driving mission leaves: the host, then (another group) a friend
    for own in('host','friend'):
        H,G,K=await three(b); print('----',own,'tails Nitro and leaves:',how); await H.E("game.set('seenAvenue');0"); await asyncio.sleep(1.3)
        w=H if own=='host' else K; L=[G,K] if own=='host' else [H,G]
        await warp_all('avenue',30,14); [await x.until("game.coop.mapId()==='avenue'&&game.fade===0&&!game.busy",15) for x in(H,G,K)]; await asyncio.sleep(1); await H.E("game.set('ch5Active');game.set('ch5Tail');0"); await asyncio.sleep(1.5)   # (everybody goes on his own now: all there first, then the mission)
        await w.E("game.runScript(async()=>{await __SCRIPTS.onEnter(game,null)},'story');0"); await asyncio.sleep(3); q=[await x.E(TL) for x in(w,*L)]; ok('he has the mission, the others see Nitro',json.loads(q[0])[0] is not None and all(json.loads(x)[1]==1 for x in q),q)
        print('new host after',await leaves(w,L,how)); await asyncio.sleep(7 if own=='friend' else 3); q=[await x.E(TL) for x in L]; n=[x for x in L if await x.E("!!game.watch")]; ok('one of the others has it now, and there is one Nitro',len(n)==1 and all(json.loads(x)[1]==1 for x in q),q); await alive(L,'the avenue lives')
        for x in L: await x.pg.close()
async def film(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); print('---- the next host is watching a film'); await G.E("game.runScript(()=>game.filmFor(-1));0"); await G.until("!!game.cine",5); await asyncio.sleep(2)
    if how=='goto': print('handed',await H.E("(()=>{const s=game.coop.s;return s.handOver(s.online().find(i=>game.coop.others.get(i)&&!game.coop.others.get(i).map))})()")); await asyncio.sleep(1.5)
    print('new host after',await leaves(H,[G,K],how),G.n if await G.E("game.coop.host") else K.n); await asyncio.sleep(3); print([await x.E(ST) for x in(G,K)]); await G.E(SKIP); await asyncio.sleep(3); await warp_all('xaravgi',22,24); await asyncio.sleep(4); await alive([G,K],'together after the film')
async def film0(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24); await G.E("game.runScript(()=>game.filmFor(-1));0"); await G.until("!!game.cine",5)
    for i in range(16):
        await asyncio.sleep(1); print([round(time.time()%1000,1)]+[(await x.E("[game.save.time.toFixed(0),!!game.cine,game.coop.preT.toFixed(0),game.coop.tSeen.toFixed(0),game.coop.mapId()].join()"),round(time.time()%1000,1)) for x in(H,G,K)])
        if i==6: await G.E(SKIP)
async def travel(b,how):
    H,G,K=await three(b); await go_to([H,G,K],'xaravgi',22,24)
    for who in('host','friend'):
        print('---- leaving for somewhere while the host goes:',who); w=H if who=='host' else K; await w.E("(()=>{const w=game.world.def.warps.find(q=>q.to==='orchard'||q.to==='avenue'||!game.maps[q.to].indoor);game.runScript(()=>game.enter?game.enter(w.to,w.tx,w.ty,w.dir):game.coop.leave(w.to,w.tx,w.ty,w.dir))})()"); await asyncio.sleep(.25); print('leaving',await w.E("JSON.stringify(game.coop.leaving)")); print('new host after',await leaves(H,[G,K],how)); await asyncio.sleep(6); await alive([G,K],'they are together'); return
CASES={'film0':film0,'film':film,'travel':travel,'tail':tail,'talk':talk,'freeze':freeze,'calm':calm,'fight':fight,'drive':drive,'scene':scene}
if __name__=='__main__':
    go(lambda b:CASES[sys.argv[1]](b,sys.argv[2]))
