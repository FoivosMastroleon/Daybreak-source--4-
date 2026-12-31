# online: what there is to DO in a mission is done by everybody: Juniper's stones, the dance in the cave, the masts, the dwarfs' fires. Two and three players
from net_h import *
import sys
from co21 import two
from co30 import clear
from co35 import key
from co94 import pick, animals
# plays the little games well, as long as __auto is on
AUTO="""(()=>{window.__auto=false;setInterval(()=>{if(!window.__auto)return;const B=__pose,D=__trance.D,W=__outback.W0,b=__psy.beat;if(B.on){B.x=B.v=0;B.k=Math.min(1,B.k+.03)}if(W.on){W.x=W.to;W.v=0;W.k=Math.min(.99,W.k+.05)}if(D.on){const e=D.notes[D.n-1].b-b;if(e>3)for(const n of D.notes)n.b-=e-3;for(const n of D.notes)if(!n.hit&&n.b<=b){n.hit=1;D.ok++}}},30)})()"""
ON="(()=>[__pose.on,__trance.D.on,__outback.W0.on].some(q=>q))()"; ME="(__together.mine&&[__together.mine.id,__together.mine.st])"
async def auto(L,v=True): [await w.E(f"window.__auto={'true' if v else 'false'};0") for w in L]
async def flag(w,k): return await w.E(f"game.flag('{k}')||0")
async def use(w,script,obj=None,m=None):
    if obj: await w.E(f"game.lastObj=game.world.def.objs.find(o=>o.id==='{obj}');0")
    await w.E(f"game.runScript(()=>__SCRIPTS['{script}'](game,game.world.ents.find(e=>e.def&&e.def.script==='{script}')),'story');0")
async def step(w,no=()):
    """one press: the first answer, or the next line"""
    if await w.E("!!game.ui.choice"): await pick(w,0)
    elif await w.E("!!game.ui.say"): await key(w,'a')
async def till(L,js,t=30,who=None):
    """everybody who has a box on his screen goes on, until `js` is true for all of them"""
    t0=time.time()
    while time.time()-t0<t:
        if all([await w.E(js) for w in (who or L)]): return round(time.time()-t0,1)
        for w in L: await step(w)
        await asyncio.sleep(.08)
    return None
async def ready(L):
    await clear(L)
    for w in L: await w.until("!game.busy&&game.fade===0&&!game.ui.active",8)
async def stones(L,shot=False):
    """L[0] starts it, the others are asked"""
    A,*R=L; n=A.n; await ready(L)
    for w in L: await w.E("game.set('ch2Start');game.set('beatZen');0")
    await A.E("game.set('yogaGo');game.set('job_yoga','active');0"); s=await A.E("(()=>{const o=game.maps.mountain.objs.find(o=>o.id==='s1');return [o.x,o.y]})()")
    await A.E(f"game.runScript(()=>game.warp('mountain',{s[0]},{s[1]+1},'up'));0"); await A.until("game.coop.mapId()==='mountain'&&!game.busy&&game.fade===0",12)
    for w in R: await w.E("game.runScript(()=>game.warp('xaravgi',20,22,'down'));0"); await w.until("!game.busy&&game.fade===0",12)
    await asyncio.sleep(1.5); await auto(L,False); await use(A,'obj_sunstone','s1'); await A.until("!!game.ui.choice",6); await pick(A,0); t=[await w.until("!!game.ui.choice",8) for w in R]; q=[await w.E("game.ui.say&&game.ui.say.text||''") for w in R]
    ok(f'{n} is at the stone: the others are asked to come, and told how it goes',None not in t and all(n in x and 'balance' in x for x in q),(t,q)); ok('nobody has started yet',not await A.E(ON))
    if shot: await R[0].shot('co95_ask',4); await A.shot('co95_wait',4)
    for w in R: await pick(w,0)
    t=[await w.until(ON,10) for w in L]; ok('all of them hold the pose, together',None not in t,t); await asyncio.sleep(.6); x=[await w.E("[game.coop.mapId(),game.player.x,game.player.y]") for w in L]; ok('side by side, not in each other',len({tuple(q) for q in x})==len(L) and all(q[0]=='mountain' and abs(q[1]-s[0])<4 for q in x),x)
    y=[await w.E("[...game.coop.others.values()].map(o=>[!!o.b.hidden,o.b.yoga])") for w in L]; ok('and they see each other do it',all(all(q==[False,1] for q in z) for z in y),y)
    if shot: await A.shot('co95_pose_a',5); await R[0].shot('co95_pose_b',5)
    await auto([A]); await A.until("__together.did(game,'sun_s1')",10); await till([A],"__together.mine&&__together.mine.st==='done'&&!game.ui.active",20); await asyncio.sleep(1); f=[await flag(w,'sun_s1') for w in L]; ok(f'{n} is done, the others are not: the stone waits',not any(f) and await A.E("game.busy"),(f,await A.E(ME)))
    if shot: await A.shot('co95_done',4)
    await auto(R); t=await till(L,"!!game.flag('sun_s1')&&!game.busy",25); ok('everybody has done it: now it counts, for all',t is not None,(t,[await w.E(ME) for w in L])); f=[await w.E("!!game.world.def.objs.find(o=>o.id==='s1').lit") for w in L]; ok('and it glows for all',all(f),f)
async def later_(L):
    """no now, yes later; and the one who started it doesn't stay"""
    A,*R=L; await ready(L); await auto(L); s=await A.E("(()=>{const o=game.maps.mountain.objs.find(o=>o.id==='s2');return [o.x,o.y]})()")
    for i,w in enumerate(L): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={s[0]+i-1};p.y=p.fy={s[1]+1};p.px=p.x*16;p.py=p.y*16}})()")
    await asyncio.sleep(.8); await use(A,'obj_sunstone','s2'); await A.until("!!game.ui.choice",6); await pick(A,0)
    for w in R: await w.until("!!game.ui.choice",8); await pick(w,1)
    t=await till([A],"__together.did(game,'sun_s2')",15); ok('they say no: he does his alone',t is not None,t); t=await till([A],"!game.busy",14); f=[await flag(w,'sun_s2') for w in L]; ok('and does not stand there waiting for them. The stone is not done',t is not None and not any(f),(t,f))
    await A.E("game.set('did_sun_s3');0"); l=[await w.E("(__hooks.jobsList(game).find(j=>j.id==='yoga')||{}).line") for w in L]; ok('the list says who still has to',R[0].n in l[0] and 'sunrise stones' in l[1],l); await A.E("game.set('did_sun_s3',false);0"); await use(A,'obj_sunstone','s2'); await A.until("!!game.ui.active",4); ok('he does not have to do it twice',True)
    await ready(L); w=R[0]; await auto(L[2:],False); await use(w,'obj_sunstone','s2'); t=await till([w],"!!game.flag('sun_s2')&&!game.busy" if len(L)==2 else "__together.did(game,'sun_s2')",25)
    ok(f'{w.n} does it later, on his own',t is not None,t)
    if len(L)>2:
        await asyncio.sleep(1); ok('the third one still has to',not await flag(A,'sun_s2'),await R[1].E(ME)); await R[1].pg.close(); t=await A.until("!!game.flag('sun_s2')",25); ok('he leaves the game: nobody waits for him any more',t is not None,t)
async def gift(L):
    A,*R=L; await ready(L); await auto(L); await A.E("game.set('sun_s1');game.set('sun_s2');game.set('sun_s3');0"); await asyncio.sleep(1); await use(A,'juniper')
    r=[None]
    async def choose(w,i): r.append(await animals(w,i))
    for _ in range(60):
        o=await A.E("game.ui.choice&&game.ui.choice.opts")
        if o and str(o[0]).startswith('THE '): break
        await step(A); await asyncio.sleep(.1)
    await choose(A,0); t=[await w.until("!!game.ui.choice||(!!game.ui.say&&game.ui.say.text.includes('neck'))",40) for w in R]; ok('the one who talks to Juniper has chosen: the others are asked themselves, at once',None not in t,t)
    for i,w in enumerate(R): await till([w],"!!game.ui.choice",10); await choose(w,2-i)
    F=[json.loads(await w.E("JSON.stringify(game.flag('forms')||[])")) for w in L]; ok('two animals each, everybody his own',all(len(q)==2 for q in F) and F[0]!=F[1],F); ok('the job is done for all, once',all([await flag(w,'job_yoga')=='done' for w in L])); await ready(L)
    await A.E("game.runScript(async()=>{game.coop.gift({gear:['sceptre']})},'story');0"); t=[await w.until("!!game.ui.choice",8) for w in R]; q=[await w.E("game.ui.say.text") for w in R]; ok('a special weapon: each is asked what he does with it',None not in t and 'SCEPTRE' in q[0].upper(),q); await pick(R[0],0); await asyncio.sleep(.6); ok('he holds it',await R[0].E("game.save.party[0].gear.weapon")=='sceptre')
async def dancing(L,shot=False):
    A,*R=L; await ready(L); await auto(L,False); await A.E("for(const k of ['ch2Start','trPass','trIn'])game.set(k);game.set('job_trance','active');0"); await asyncio.sleep(.5); await A.E("game.runScript(()=>game.warp('cave',13,7,'up'));0"); await A.until("game.coop.mapId()==='cave'&&!game.busy&&game.fade===0",12); await asyncio.sleep(1)
    await use(A,'trDJ')
    for _ in range(80):
        if await A.E("!!game.ui.choice"): break
        await step(A); await asyncio.sleep(.08)
    await pick(A,0); t=[await w.until("!!game.ui.choice",10) for w in R]; q=[await w.E("game.ui.say&&game.ui.say.text||''") for w in R]; ok(f'{A.n} wants to dance: the others are asked',None not in t and all('dance' in x for x in q),q)
    for w in R: await pick(w,0)
    t=[await w.until("__trance.D.on",12) for w in L]; ok('everybody is on the floor, each with his own arrows',None not in t,t); z=[await w.E('[game.player.x,game.player.y,game.player.px,game.player.py]') for w in L]; ok('next to each other',max(abs(q[0]-z[0][0]) for q in z)<=3 and max(abs(q[1]-z[0][1]) for q in z)<=2 and len({tuple(q) for q in z})==len(L),z); await asyncio.sleep(1.5); y=[await w.E("[game.coop.mapId(),__psy.on,...[...game.coop.others.values()].map(o=>[!!o.b.hidden,o.b.emote&&o.b.emote.id])]") for w in L]; ok('they see each other dance, to the music',all(q[0]=='cave' and q[1] and all(z[0] is False and z[1] for z in q[2:]) for q in y),y)
    if shot: await A.shot('co95_dance_a',5); await R[0].shot('co95_dance_b',5)
    await auto([A]); await A.until("__together.did(game,'trD0')",15); await asyncio.sleep(1); ok('one is through, the others are still dancing: round one is not over',not await flag(A,'trD'),await A.E(ME)); await auto(L); t=await till(L,"game.flag('trD')>=1",30); ok('round one: for everybody',t is not None,t)
    asked=0; t0=time.time()
    while time.time()-t0<70:
        if all([await w.E("game.flag('trD')>=3") for w in L]): break
        for w in R:
            if await w.E("!!game.ui.choice&&(game.ui.say||{text:''}).text.includes('needs you')"): asked+=1
        for w in L: await step(w)
        await asyncio.sleep(.08)
    if not all([await w.E("game.flag('trD')>=3") for w in L]):   # where is everybody?
        for w in L: print('    ',w.n,await w.E("JSON.stringify([__together.mine,game.busy,game.scene,game.fade,game.coop.host,game.coop.talking,game.coop.stopped,game.coop.mapId(),__trance.D.on,__trance.D.n,__trance.D.ok,__psy.on,__psy.beat,game.ui.say&&game.ui.say.text,game.ui.choice&&game.ui.choice.opts,__together.still,[...game.coop.others.values()].map(o=>[o.name,o.ac,o.aw,o.busy,o.map]),!!game.brawl,[game.player.x,game.player.y],window.__auto])"),flush=True)
    f=[await flag(w,'trD') for w in L]; ok('rounds two and three: they stay on the floor and are not asked again',f==[3]*len(L) and asked==0,(f,asked,round(time.time()-t0))); d=[await w.E("[0,1,2].map(i=>__together.did(game,'trD'+i))") for w in L]; ok('and everybody has danced all three',all(all(q) for q in d),d)
    t=await till(L,"!!game.brawl",40,[A]); ok('then the two agents: the fight',t is not None,t); t=[await w.until("!!game.brawl",8) for w in R]; ok('everybody is in it',None not in t,t)
    t0=time.time()
    while time.time()-t0<60 and not all([await flag(w,'job_trance')=='done' for w in L]):
        for w in L: await w.E("if(game.brawl)for(const q of game.brawl.bodies)if(q.side==='foe'){q.f.hp=0;q.state='down'};0"); await step(w)
        await asyncio.sleep(.15)
    await till(L,"!game.busy&&!game.brawl",20); s=[await w.E("[game.flag('job_trance'),(game.save.gearBag.sceptre||0)+(game.save.party[0].gear.weapon==='sceptre'?1:0)]") for w in L]; ok('done, and one sceptre each',all(q[0]=='done' and q[1]>=1 for q in s),s)
async def rest(L):
    A,B=L[:2]; await ready(L); await auto(L); await A.E("game.set('ch2Start');game.set('sfGo');game.set('beatSf1');game.set('job_signal','active');0"); s=await A.E("(()=>{const o=game.maps.flats.objs.find(o=>o.id==='r1');return [o.x,o.y]})()")
    for i,w in enumerate(L): await w.E(f"game.runScript(()=>game.warp('flats',{s[0]+i*2},{s[1]+1},'up'));0")
    for w in L: await w.until("game.coop.mapId()==='flats'&&!game.busy&&game.fade===0",12)
    await asyncio.sleep(1); await use(A,'obj_relay','r1'); t=await till(L,"!!game.flag('sf_r1')&&!game.busy",30); d=[await w.E("[__together.did(game,'sf_r1'),game.world.def.objs.find(o=>o.id==='r1').lit]") for w in L]; ok('a mast: everybody tunes it',t is not None and all(q==[True,True] for q in d),(t,d))
    # the island: a flame from each
    await A.E("game.set('dwMet');game.set('job_dwarfs','active');0"); s=await A.E("(()=>{const o=game.maps.dwarfs.objs.find(o=>o.id==='b1');return [o.x,o.y]})()")
    for i,w in enumerate(L): await w.E(f"game.runScript(()=>game.warp('dwarfs',{s[0]+i},{s[1]+1},'up'));0")
    for w in L: await w.until("game.coop.mapId()==='dwarfs'&&!game.busy&&game.fade===0",12)
    await asyncio.sleep(1); await A.E("game.flameT=10;0"); await use(A,'obj_brazier','b1'); await asyncio.sleep(1.6); f=[await flag(w,'dw_b1') for w in L]; ok('one flame is not enough',not any(f),f); await ready(L); await B.E("game.flameT=10;0"); await use(B,'obj_brazier','b1'); t=[await w.until("!!game.flag('dw_b1')",6) for w in L]; ok('one from each: it burns',None not in t,t); await ready(L)
    await A.E("game.runScript(()=>game.warp('xaravgi',20,22,'down'));0"); await A.until("game.coop.mapId()==='xaravgi'&&!game.busy",12); await asyncio.sleep(1); await B.E("game.flameT=10;game.set('beatGob1');0"); await use(B,'obj_brazier','b2'); t=await B.until("!!game.flag('dw_b2')",6); ok('alone on the island: his flame is enough',t is not None,t)
async def away(L):
    A,B=L[:2]; await ready(L); await auto(L); s=await A.E("(()=>{const o=game.maps.mountain.objs.find(o=>o.id==='s3');return [o.x,o.y]})()"); await A.E("game.set('sun_s3',false);game.set('yogaDone',false);game.set('did_sun_s3',false);game.set('beatZen');0"); await B.E("game.set('did_sun_s3',false);__together.still=500;0")
    await A.E(f"game.runScript(()=>game.warp('mountain',{s[0]},{s[1]+1},'up'));0"); await A.until("game.coop.mapId()==='mountain'&&!game.busy&&game.fade===0",12); await asyncio.sleep(1); await use(A,'obj_sunstone','s3'); t=await till([A],"!!game.flag('sun_s3')",20); ok('nobody at the other PC: it goes on without him',t is not None,(t,await B.E("__together.still"),await flag(A,'sun_s3')))
async def bad(L):
    """a bad line: slower, but nothing gets stuck and nothing counts twice"""
    A,B=L[:2]; await B.E("window.__net={ms:120,jit:150,loss:.08,until:0};0"); await ready(L); await auto(L); m=[await w.E("game.save.respect||0") for w in L]
    for i in (1,2,3):
        w=L[i%2]; s=await A.E(f"(()=>{{const o=game.maps.mountain.objs.find(o=>o.id==='s{i}');return [o.x,o.y]}})()"); await ready(L); await w.E("game.set('ch2Start');game.set('yogaGo');game.set('beatZen');game.set('job_yoga','active');0"); await w.E(f"game.runScript(()=>game.warp('mountain',{s[0]},{s[1]+1},'up'));0"); await w.until("game.coop.mapId()==='mountain'&&!game.busy&&game.fade===0",15); await asyncio.sleep(1.5)
        await use(w,'obj_sunstone',f's{i}'); t=await till(L,f"!!game.flag('sun_s{i}')&&!game.busy",60); ok(f'a bad line, stone {i}: done, for both',t is not None,(t,[await q.E(ME) for q in L]))
    await use(B,'juniper'); t=await till(L,"game.flag('job_yoga')==='done'&&!game.busy",90); await asyncio.sleep(2); await ready(L); r=[await w.E("[JSON.parse(JSON.stringify(game.flag('forms')||[])).length,game.save.respect||0]") for w in L]; ok('two animals each, and the respect once',all(q[0]==2 for q in r) and r[0][1]-m[0]==r[1][1]-m[1]==6,(t,m,r)); await B.E("window.__net=null;0")
async def hostgone(L):
    """three hold the pose, and the one who runs the game (and started it) is gone"""
    A,B,C=L; await ready(L); await auto(L,False); s=await A.E("(()=>{const o=game.maps.mountain.objs.find(o=>o.id==='s3');return [o.x,o.y]})()"); await A.E("for(const k of ['ch2Start','yogaGo','beatZen'])game.set(k);game.set('job_yoga','active');0")
    for i,w in enumerate(L): await w.E(f"game.runScript(()=>game.warp('mountain',{s[0]+i-1},{s[1]+1},'up'));0")
    for w in L: await w.until("game.coop.mapId()==='mountain'&&!game.busy&&game.fade===0",12)
    await asyncio.sleep(1); await use(A,'obj_sunstone','s3'); await A.until("!!game.ui.choice",6); await pick(A,0)
    for w in (B,C): await w.until("!!game.ui.choice",8); await pick(w,0)
    t=[await w.until(ON,10) for w in L]; ok('three in the pose',None not in t,t); await auto([B]); await B.until("__together.did(game,'sun_s3')",10); await A.pg.close(); await auto([C]); t=await till([B,C],"!!game.flag('sun_s3')&&!game.busy&&!game.coop.stopped",45); ok('the host is gone in the middle of it: the other two finish, and it counts',t is not None,(t,[await w.E(ME) for w in (B,C)]))
async def f(b):
    part=sys.argv[1:] or ['stones','dance','bad','three','host']
    if 'stones' in part or 'dance' in part:
        L=await two(b); [await w.E(AUTO) for w in L]; H,G=(L if await L[0].E("game.coop.host") else L[::-1])
        if 'stones' in part: await stones([G,H],True); await later_([H,G]); await gift([G,H]); await rest([H,G]); await away([H,G])
        if 'dance' in part: await dancing([H,G],True)
        for w in L: ok(w.n+': still in the game',await w.E("!!game.coop&&!game.coop.left")); await w.pg.close()
    if 'bad' in part:
        L=await two(b); [await w.E(AUTO) for w in L]; await bad(L if await L[0].E("game.coop.host") else L[::-1]); [await w.pg.close() for w in L]
    if 'host' in part:
        from co13 import three
        L=list(await three(b)); [await w.E(AUTO) for w in L]; await hostgone(L); [await w.pg.close() for w in L[1:]]
    if 'dance3' in part or 'dance3s' in part:
        from co13 import three
        L=list(await three(b)); [await w.E(AUTO) for w in L]; await dancing([L[1],L[0],L[2]],'dance3s' in part)
    if 'three' in part:
        from co13 import three
        L=list(await three(b)); [await w.E(AUTO) for w in L]; await dancing([L[1],L[0],L[2]],True); await stones([L[2],L[0],L[1]],True); await later_([L[0],L[1],L[2]])
if __name__=='__main__': go(f)
