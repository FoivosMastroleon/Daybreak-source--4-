# online: whoever has the best line hosts, one clock, a talk that leaves the other's camera alone, shapes for everybody, Big Gus for everybody, Duke's pad
from net_h import *
import net_h, sys
from co21 import two
from co30 import clear
from co35 import cam, close, key, MIR
TM="(()=>{const c=game.coop;return [game.save.time,c.T,c.rate]})()"
FORMS="[JSON.stringify(game.flag('forms')||[]),game.busy,!!game.ui.choice]"
async def times(L): return [t[0] for t in await asyncio.gather(*[w.E(TM) for w in L])]
async def bad_line(w,on=True): await w.E("window.__net=%s;0"%("{ms:70,jit:160,loss:.08,until:0}" if on else "null"))
async def pick(w,i):
    """answers the menu on his screen with number i"""
    if await w.until("!!game.ui.choice",8) is None: return False
    await w.E(f"(()=>{{const c=game.ui.choice;game.ui.choice=null;c.resolve({i})}})()"); return True
async def animals(w,i):
    """takes number i, says yes, takes number i again, says yes"""
    if await w.until("!!game.ui.choice",8) is None: return False
    for _ in range(60):
        if not await w.E("game.busy||game.ui.active"): return True
        o=await w.E("game.ui.choice&&game.ui.choice.opts")
        if o: await pick(w,i if any(str(q).startswith('THE ') for q in o) else 0)
        elif await w.E("!!game.ui.say"): await key(w,'a')
        await asyncio.sleep(.2)
    return False
async def host(b,worst):
    """the same two friends, once with a bad line here, once there"""
    A,B=await asyncio.gather(*[game(b,n) for n in('Ann','Bob')]); W={'Ann':A,'Bob':B}; await bad_line(W[worst])
    for w,n,i in((A,'Ann',2),(B,'Bob',1)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2')
    t=await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",25) for w in(A,B)]); h=[n for n in W if await W[n].E("game.coop.host")]; ids=[await w.E("game.coop.s.hostId") for w in(A,B)]
    ok(f'{worst} has a bad line: the other one hosts, and both say so',h==[n for n in W if n!=worst] and ids[0]==ids[1] and None not in t,(h,t)); await bad_line(W[worst],False)
    for w in(A,B): await w.pg.close()
async def clock(H,G):
    await warp_all('xaravgi',17,22); await clear([H,G]); await asyncio.sleep(1.5); a=await times([H,G]); t0=time.time(); d=[]
    for i in range(12): await asyncio.sleep(.5); q=await times([H,G]); d.append(abs(q[0]-q[1]))
    b_=await times([H,G]); el=time.time()-t0; ok('the same time on both, all the time',max(d)<.6,round(max(d),2)); ok('a second is a minute, for both',all(abs((y-x)-el)<1.2 for x,y in zip(a,b_)),[round(y-x,2) for x,y in zip(a,b_)]+[round(el,2)])
    # a guest cannot push the clock by himself: what he adds is asked for, and it's the same for both
    for w,n in((G,'guest'),(H,'host')):
        t=await times([H,G]); await w.E("game.save.time+=90;0"); await asyncio.sleep(1.2); u=await times([H,G]); ok(f'{n} sleeps an hour and a half: later for both, once',all(88<y-x<95 for x,y in zip(t,u)) and abs(u[0]-u[1])<.6,[round(y-x,1) for x,y in zip(t,u)])
    t=await times([H,G]); await asyncio.gather(*[w.E("game.save.time+=60;0") for w in(H,G)]); await asyncio.sleep(1.3); u=await times([H,G]); ok('both at the same moment: an hour, not two',all(58<y-x<66 for x,y in zip(t,u)),[round(y-x,1) for x,y in zip(t,u)])
    # over midnight, and into a film of the host's
    await H.E("game.save.time=Math.floor(game.save.time/1440)*1440+1437;0"); await asyncio.sleep(5); q=await asyncio.gather(*[w.E("[game.day,Math.floor(game.save.time)%1440]") for w in(H,G)]); ok('midnight: the same day on both',q[0][0]==q[1][0] and abs(q[0][1]-q[1][1])<=1 and q[0][1]<60,q)
    await H.E("game.save.time+=600;0"); await asyncio.sleep(1); t=await times([G]); t0=time.time(); await H.E("game.runScript(()=>game.filmFor(-1));0"); f=await H.until("!!game.cine",6); await asyncio.sleep(4); u=await times([G]); ok('the host watches a film: the guest\'s clock goes on',f is not None and abs((u[0]-t[0])-(time.time()-t0))<1.5,(round(u[0]-t[0],1),round(time.time()-t0,1)))
    await H.E(SKIP); await clear([H,G]); await asyncio.sleep(1.5); q=await times([H,G]); ok('and afterwards they agree',abs(q[0]-q[1])<.6,q)
    # benches
    for w in(H,G): await w.E("window.__s0=window.__seat;0")
    async def rate(L):
        for w in(H,G): await w.E("window.__seat=%s;0"%("{st:'sit'}" if w in L else "window.__s0"))
        await asyncio.sleep(1); t=await times([H,G]); t0=time.time(); await asyncio.sleep(2); u=await times([H,G]); return [round((y-x)/(time.time()-t0),1) for x,y in zip(t,u)]
    r=await rate([G]); ok('a guest sits on a bench alone: the time stays normal for both',all(.7<q<1.4 for q in r),r); r=await rate([H]); ok('the host alone: the same',all(.7<q<1.4 for q in r),r); r=await rate([H,G]); ok('both sit: it flies, for both',all(8<q<12 for q in r),r); r=await rate([]); ok('and back to normal',all(.7<q<1.4 for q in r),r)
async def talk(H,G):
    for a,o,n,story in((H,G,'host',1),(G,H,'guest',1),(G,H,'guest, to a passer-by,',0)):
        await warp_all('xaravgi',20,20); await clear([H,G]); await asyncio.sleep(1.5); await o.E("game.ui.barkMsg=null;0")
        e=await a.E("(()=>{const STORY=%s,p=game.player,L="%('true' if story else 'false')+"game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.script&&e.def.name&&!e.remote&&!(e.sitK>0)&&!e.moving&&e.look.kind!=='dog'&&(e.def.ped===undefined)===STORY).sort((x,y)=>Math.hypot(x.x-p.x,x.y-p.y)-Math.hypot(y.x-p.x,y.y-p.y));return [L[0].id,L[0].def.name]})()")
        c0=await cam(o); await a.E(f"window.NP=game.world.ents.find(e=>e.id==='{e[0]}');game.runScript(async()=>{{game.world.ents.includes(NP);await game.say('(He laughs.)');await game.say('I have a very long story about this street.','{e[1]}');await game.say('And the end of it.','{e[1]}')}},'story',NP);0"); await a.until("!!game.ui.say",6); await key(a,'a'); await key(a,'a'); await asyncio.sleep(.7)
        await a.E(f"window.__hooks.act(game,NP,'wave',3);0"); await asyncio.sleep(.4); em=await asyncio.gather(*[w.E(f"(()=>{{const e=game.world.ents.find(e=>e.id==='{e[0]}');return e&&e.emote&&e.emote.id}})()") for w in(a,o)]); ok(f'{n} talks: what the hands of the other one do is seen by both',em==['wave','wave'],(e,em,await a.E("[NP.moving,NP.hidden,NP.lie,NP.sit,game.world.ents.includes(NP),NP.lent,NP.act,!!NP.look.beast,NP.look.kind]")))
        m=await o.E(MIR if story else "game.ui.barkMsg&&['',game.ui.barkMsg.text]"); ok('the words too',bool(m and 'story' in m[1]),m); c1=await cam(o); ok('the camera of the one who listens did not move',close(c0,c1),(c0,c1)); await o.shot('co94_listen_'+n[:5]+str(story),3)
        p0=await o.E("game.player.py"); await o.E("__input.down('down');0"); await asyncio.sleep(.5); await o.E("__input.up('down');0"); ok('and he can walk',await o.E("game.player.py")>p0+4); await clear([H,G]); await asyncio.sleep(1.2)
        em=await asyncio.gather(*[w.E(f"(()=>{{const e=game.world.ents.find(e=>e.id==='{e[0]}');return !!(e&&e.emote&&e.emote.id==='wave')}})()") for w in(a,o)]); ok('over: nobody is stuck in it',em==[False,False],em)
async def shapes(H,G):
    await warp_all('xaravgi',20,20); await clear([H,G]); await asyncio.sleep(1)
    await H.E("game.set('yogaDone');0"); await G.until("!!game.flag('yogaDone')",5)
    # both are asked at once, by themselves (together.ts). LATER is fine too
    for w in(H,G):
        for _ in range(60):
            if await w.E("!!game.ui.choice"): break
            if await w.E("!!game.ui.say"): await key(w,'a')
            await asyncio.sleep(.1)
        o=await w.E("game.ui.choice&&game.ui.choice.opts"); ok(w.n+' is asked by himself, and can say later',bool(o) and 'LATER' in o,o); await pick(w,o.index('LATER') if o and 'LATER' in o else 0); await w.until("!game.busy",5)
    # the host is in a scene of the story (nobody else can have one), and the guest picks his animals in the meantime
    await H.E("game.runScript(async()=>{await game.say('One moment.','Honey Bob');await game.say('Two.','Honey Bob')},'story');0"); await H.until("!!game.ui.say",5)
    await key(G,'form'); r=await animals(G,0); await asyncio.sleep(.6); q=await G.E(FORMS); ok('a guest picks two animals while the host is in a scene',r and len(json.loads(q[0]))==2 and await H.E("!!game.ui.say") and not q[1],(r,q)); await clear([H,G])
    ok('that took nothing from the host',json.loads((await H.E(FORMS))[0])==[]); await key(H,'form'); r=await animals(H,2); await asyncio.sleep(.6); a,c=await asyncio.gather(H.E(FORMS),G.E(FORMS)); ok('the host picks his own two',len(json.loads(a[0]))==2 and a[0]!=c[0],(a,c))
    # both open the menu at the same moment
    await asyncio.gather(key(H,'form'),key(G,'form')); r=await asyncio.gather(*[w.until("!!game.ui.choice",5) for w in(H,G)]); ok('both choose at the same time',None not in r,r); await asyncio.gather(pick(H,0),pick(G,1)); await asyncio.sleep(1); x=[await w.E("[__forms.S.id,[...game.coop.others.values()][0].b.look.beast||'']") for w in(H,G)]; ok('both are what they chose, and each sees the other one',x[0][0] and x[1][0] and x[0][0]==x[1][1] and x[1][0]==x[0][1],x)
    await H.shot('co94_shapes_h',6); await G.shot('co94_shapes_g',6)
    await asyncio.gather(key(H,'form'),key(G,'form')); await asyncio.sleep(1); x=[await w.E("[__forms.S.id,[...game.coop.others.values()][0].b.look.beast||'']") for w in(H,G)]; ok('and back',x==[['',''],['','']],x)
    n0=[json.loads((await w.E(FORMS))[0]) for w in(H,G)]; owed=[await w.E("!!__hooks.owedForm(game)") for w in(H,G)]; ok('nothing is owed twice',owed==[False,False] and [len(q) for q in n0]==[2,2],(owed,n0))
    b0=[await w.E("game.save.bag.runestone||0") for w in(H,G)]; await G.E("game.giveAll({runestone:3});0"); await asyncio.sleep(.8); b1=[await w.E("game.save.bag.runestone||0") for w in(H,G)]; ok('what a story hands out: everybody gets it, once',[y-x for x,y in zip(b0,b1)]==[3,3],(b0,b1))
async def fight(H,G):
    """a shared fight: whoever turns into an animal in it is one for both, with its teeth"""
    for w,f in((H,'bear'),(G,'wolf')): await w.E(f"game.set('forms',['{f}']);__forms.S.e=60;game.save.party[0].hp=170;0")
    BODY="(n=>{const q=game.brawl&&game.brawl.bodies.find(q=>n?q.net:q.ctl==='p1');return q&&[q.look.beast||'',q.weapon.name,Math.round(q.spd)]})"
    for who,o,n in((H,G,'host'),(G,H,'guest')):
        await clear([H,G]); await warp_all('xaravgi',20,22); await clear([H,G]); await asyncio.sleep(1.5)
        await who.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['thug',4]],undefined,0,[],{street:true});},'story');0"); t=[await w.until("!!game.brawl",10) for w in(who,o)]; ok(f'{n} starts a fight, both are in it',None not in t,t)
        for w in(who,o): await w.E("window.IV=setInterval(()=>{const b=game.brawl;if(!b)return clearInterval(IV);for(const q of b.bodies){q.f.hp=q.max=9999;}},50);0")
        await asyncio.sleep(1); b0=[await w.E(BODY+"(0)") for w in(who,o)]; await asyncio.gather(key(who,'form'),key(o,'form')); await asyncio.sleep(1.2); m=[await w.E(BODY+"(0)") for w in(who,o)]; x=[await w.E(BODY+"(1)") for w in(who,o)]
        ok(f'{n}\'s fight: both change, each sees the other one, and the fight knows it',all(q and q[0] for q in m) and x[0] and x[1] and x[0][0]==m[1][0] and x[1][0]==m[0][0] and x[0][1]==m[1][1],(b0,m,x)); await who.shot('co94_fight_'+n,4)
        await asyncio.gather(key(who,'form'),key(o,'form')); await asyncio.sleep(1.2); x=[await w.E(BODY+"(1)") for w in(who,o)]; ok('and back to their own hands',x[0] and x[1] and x[0][0]==x[1][0]=='' and x[0][1]==b0[1][1],x)
        for w in(who,o): await w.E("clearInterval(IV);0")
        await who.E("for(const q of game.brawl.bodies)if(q.side==='foe'){q.f.hp=0;q.state='down'};0"); t=[await w.until("!game.brawl&&!game.busy",20) for w in(who,o)]; ok('over for both',None not in t,t)
async def three_(b):
    """three: the best line hosts; he leaves, and the better one of the two that are left goes on, with the same clock"""
    from co13 import three
    BAD={'Ann':0,'Bob':1,'Cid':2}; g0=net_h.game
    async def g(b,n,*a,**k):
        w=await g0(b,n,*a,**k); await w.E("window.__net=%s;0"%{'Ann':'{ms:80,jit:190,loss:.1,until:0}','Bob':'{ms:35,jit:25,loss:.01,until:0}','Cid':'null'}[n]); return w
    import co13; co13.game=g; H,G,K=await three(b); co13.game=g0; ok('three: the one with the best line hosts',H.n=='Cid',H.n); ids=[await w.E("game.coop.s.hostId") for w in(H,G,K)]; ok('all three say the same',len(set(ids))==1,ids)
    t=await times([H,G,K]); ok('one clock for three',max(t)-min(t)<1,t); L=[G,K]; await H.pg.close(); await asyncio.sleep(1); await L[0].until("game.coop.playing!==false&&!game.coop.stopped",20)
    for i in range(80):
        q=[await w.E("[game.coop.host,game.coop.stopped]") for w in L]
        if sum(x[0] for x in q)==1 and not any(x[1] for x in q): break
        await asyncio.sleep(.25)
    n=[w.n for w,x in zip(L,q) if x[0]]; ok('he is gone: the better one of the other two goes on',n==['Bob'],(n,q)); await asyncio.sleep(1); u=await times(L); ok('the clock goes on from where it was',abs(u[0]-u[1])<1 and u[0]>=t[0]-1 and u[0]-t[0]<40,(t,u))
async def gus(H,G):
    await H.E("game.save.wanted=0;game.save.time=Math.floor(game.save.time/1440)*1440+1440+12*60;0"); await asyncio.sleep(1)
    g=await H.E("(()=>{const e=game.maps.panorama.npcs.find(q=>q.id==='giorgaras');return [e.x,e.y]})()")
    for w,o,n in((G,H,'guest'),(H,G,'host')):
        for q in(H,G): await q.until("!game.busy&&game.fade===0",8)
        await o.E("game.runScript(()=>game.warp('xaravgi',17,22,'down'));0"); await w.E(f"game.save.bag.lsd=2;game.runScript(()=>game.warp('panorama',{g[0]+3},{g[1]},'left'));0"); await w.until("game.coop.mapId()==='panorama'&&game.fade===0&&!game.busy",10); await asyncio.sleep(1.5); await clear([H,G])
        see=await w.until("__gf.watch>.08",12); ok(f'Big Gus watches the {n}',see is not None,await w.E("[__gf.watch,game.world.ents.filter(e=>e.id==='giorgaras').map(e=>[e.x,e.y,e.hidden]),game.player.x,game.player.y,game.save.time%1440]")); await w.shot('co94_gus_'+n,3); ok('and not the other one, who is somewhere else',await o.E("__gf.watch")<.05)
        await w.E("__gf.watch=.99;0"); t=await w.until("game.wanted>=1",6); ok(f'he calls the police about the {n}',t is not None and await w.E("game.flag('gfSnitchAt')")is not None,t); ok('the call is about him alone',await o.E("game.flag('gfSnitchAt')")is None)
        m=await w.E("game.save.money=500"); await w.E("window.R=null;game.runScript(async()=>{const P=game.startBattle([['cop',3]],'POLICE',0,[],{street:true});await new Promise(r=>setTimeout(r,1500));for(const q of game.brawl.bodies)if(q.side==='ally'){q.f.hp=0;q.state='down'};window.R=await P},'story');0"); await w.until("!!game.brawl",8)
        for i in range(60):
            if await w.E("window.R!==null&&!game.busy"): break
            if await w.E("!!game.brawl"): await w.E("for(const q of game.brawl.bodies)if(q.side==='ally')q.f.hp=0;0")
            if await w.E("!!game.ui.say||!!game.ui.choice"): await key(w,'a')
            await asyncio.sleep(.3)
        s=await w.E("[window.R,game.flag('gfStash'),game.save.bag.lsd||0]"); ok(f'arrested: his things are behind the counter ({n})',bool(s[0]=='lose' and s[1] and s[1]['items'].get('lsd')==2 and s[2]==0),s); x=await o.E("game.flag('gfStash')"); ok('his and nobody else\'s',not x or w is H,x); await w.E("game.save.wanted=0;0")
        await w.E("game.set('metGiorgaras');game.runScript(()=>__SCRIPTS.giorgaras(game),'free');0")
        for i in range(40):
            if await w.E("!!game.ui.choice"): break
            await key(w,'a'); await asyncio.sleep(.15)
        k=await w.E("game.ui.choice&&game.ui.choice.opts"); i=k.index('ASK ABOUT YOUR STUFF') if k and 'ASK ABOUT YOUR STUFF' in k else -1; ok('he can ask for it',i>=0,k)
        if i>=0:
            await pick(w,i); await asyncio.sleep(.3)
            for j in range(40):
                if await w.E("!!game.ui.choice"): break
                await key(w,'a'); await asyncio.sleep(.15)
            await pick(w,0); await asyncio.sleep(.5); ok('and buy it back',await w.E("game.save.bag.lsd")==1); await w.E("game.set('gfStash',null);0")
        for j in range(60):
            if not await w.E("game.busy"): break
            if await w.E("!!game.ui.choice"): await w.E("(()=>{const c=game.ui.choice;game.ui.choice=null;c.resolve(c.cancel)})()")
            else: await key(w,'a')
            await asyncio.sleep(.15)
async def pad(H,G):
    await clear([H,G]); await H.E("game.save.wanted=0;game.set('momCar');game.set('momCarFree');game.set('momCarDone');0"); await warp_all('avenue',22,24); await clear([H,G]); await asyncio.sleep(1.5)
    for w,o,n in((G,H,'guest'),(H,G,'host')):
        await clear([H,G]); m=[await q.E("game.save.money") for q in(w,o)]; s=await w.E("game.flag('ridesSold')||0")
        n0=await o.E("game.world.vehicles.length"); await w.E("(()=>{const v=game.world.vehicles.find(v=>v.kind==='car'&&!v.tag&&!v.rider&&!v.driver);window.VV=v;v&&game.enterVehicle(v)})()"); await asyncio.sleep(1.2); n1=await o.E("game.world.vehicles.length")
        await w.E("(()=>{const v=game.drive;v.x=__pad.x;v.y=__pad.y;v.speed=0})()"); t=await w.until("!!game.ui.choice",10)
        if t is None:
            for i in range(10): await key(w,'a'); await asyncio.sleep(.2)
        await pick(w,0); await asyncio.sleep(.8); await clear([H,G]); await asyncio.sleep(1.2); q=await asyncio.gather(*[x.E("[game.save.money,game.flag('ridesSold')||0,game.world.vehicles.length,game.coop.mapId()]") for x in(w,o)]); ok(f'Duke buys a car from the {n}: he is paid, it counts for both, the car is gone for both',q[0][0]>m[0] and q[1][0]==m[1] and q[0][1]==q[1][1]==s+1 and q[0][2]==q[1][2]<=n1-1,(m,q,n0,n1))
async def f(b):
    part=sys.argv[1:] or ['host','three','clock','talk','shapes','fight','gus','pad']
    if 'host' in part: await asyncio.gather(host(b,'Ann')); await host(b,'Bob'); PAGES.clear()
    if 'three' in part: await three_(b); PAGES.clear()
    if not set(part)-{'host','three'}: return
    A,B=await two(b); H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    for w in(H,G): await w.E("window.__noTips=1;game.set('raidPending',false);game.set('ambushPending',false);0")
    for n,q in(('clock',clock),('talk',talk),('shapes',shapes),('fight',fight),('gus',gus),('pad',pad)):
        if n in part: print('----',n,flush=True); await q(H,G)
if __name__=='__main__': go(f)
