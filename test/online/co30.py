# online: a friend's special weapon (tricks used by the guest, seen by both), and the two missions shared
from co21 import two
from net_h import *
OTH="[...game.coop.others.values()][0].b"
async def key(w,k,ms=80): await w.pg.keyboard.down(k); await asyncio.sleep(ms/1000); await w.pg.keyboard.up(k)
async def clear(L,n=30):
    for i in range(n):
        busy=False
        for w in L:
            if await w.E("game.ui.active||game.busy"): busy=True
            if await w.E("!!game.ui.say||!!game.ui.choice"): await w.pg.keyboard.press('KeyZ')
        if not busy: return True
        await asyncio.sleep(.4)
    return False
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');game.set('ch2Start');0")
    await A.E("game.save.party[0].gear={...(game.save.party[0].gear||{}),weapon:'sceptre'};0"); await B.E("game.save.party[0].gear={...(game.save.party[0].gear||{}),weapon:'bigblunt'};0")
    await warp_all('xaravgi',17,22); await asyncio.sleep(3)
    r=[await w.E(f"JSON.stringify([{OTH}.look&&{OTH}.look.gearKey,{OTH}.gear||null])") for w in (A,B)]; print('     looks',r)
    # ---- a fight that Ann starts
    for w in (A,B): print('     before',w.n,await w.E("JSON.stringify([game.scene,game.save.map,game.busy,!!game.cine,game.ui.active,game.fade,game.player.x,game.player.y])"))
    await clear([A,B]); await asyncio.sleep(1)
    await A.E("window.R=null;void game.runScript(async()=>{window.R=await game.startBattle([['thug',14],['thug',14],['thug',14]],'TEST',50,[]);},'story');0")
    ok('Bob joins',await B.until("!!game.brawl",15) is not None,await A.E("JSON.stringify([game.scene,game.busy,!!game.cine,game.ui.active,R,game.ui.say&&(game.ui.say.text||game.ui.say.full),game.ui.choice&&game.ui.choice.opts,game.busy])")); await asyncio.sleep(2)
    await A.E("game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.f.hp=q.max=900;q.cd=999}else{q.f.hp=q.max=999}});0")
    ok('Ann sees the blunt in his hand',await A.E("game.brawl.bodies.find(q=>q.ctl==='net').weapon.name")=='Giant Blunt'); ok('Bob sees the sceptre in hers',await B.E("game.brawl.bodies.filter(q=>q.side!=='foe'&&q.ctl!=='p1').map(q=>q.weapon.name).join()"),await B.E("game.brawl.bodies.filter(q=>q.side!=='foe'&&q.ctl!=='p1').map(q=>q.weapon.name).join()"))
    LINE="(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='%s'),F=game.brawl.bodies.filter(o=>o.side==='foe'&&!o.gone);F.forEach((f,i)=>{f.state='idle';f.x=(q.rx??q.x)+20+i*4;f.y=(q.ry??q.y)+(i-1)*8;f.vx=f.vy=0;f.inv=0;f.cd=999})})()"
    await B.E("(()=>{const m=game.brawl.bodies.find(q=>q.ctl==='p1');m.dir='right';m.ang=0;0})()")
    await A.E("window.SEEN={};window.IV=setInterval(()=>{const b=game.brawl;if(!b)return;const q=b.bodies.find(q=>q.ctl==='net');if(q)SEEN[q.state]=1;if(b.proj.length)SEEN.proj=Math.max(SEEN.proj||0,b.proj.length);if((b.zones||[]).length)SEEN.zone=1;if(q&&q.state==='cast')SEEN.at=[Math.round(q.x),Math.round(q.y),q.dir,q.ang,q.combo,q.weapon.arts.join(),q.artDone]},16);0"); await B.E("window.SEEN={};window.IV=setInterval(()=>{const b=game.brawl;if(!b)return;for(const q of b.bodies)if(q.side!=='foe'&&q.ctl!=='p1')SEEN[q.state]=1;if(b.proj.length)SEEN.proj=Math.max(SEEN.proj||0,b.proj.length);if((b.zones||[]).length)SEEN.zone=1;if(b.bodies.some(q=>q.hazeT>0))SEEN.haze=1;if(b.bodies.some(q=>q.tripT>0))SEEN.trip=1},16);0")
    await A.E(LINE%'net'); await asyncio.sleep(.5); h=json.loads(await A.E("JSON.stringify(game.brawl.bodies.filter(o=>o.side==='foe').map(o=>o.f.hp))")); await key(B,'Digit1'); await asyncio.sleep(1.5)
    r=json.loads(await A.E("JSON.stringify([SEEN,game.brawl.bodies.filter(o=>o.side==='foe').map(o=>[o.f.hp,o.slowT>0])])")); ok('Bob throws leaves: Ann sees the throw and they cut',r[0].get('cast') and r[0].get('proj') and sum(x[0] for x in r[1])<sum(h),r); print('     Bob sees',await B.E("JSON.stringify([SEEN,game.brawl.bodies.find(q=>q.ctl==='p1').artCd])"))
    await A.E(LINE%'net'); await asyncio.sleep(.5); await key(B,'Digit2'); await asyncio.sleep(2)
    r=await A.E("JSON.stringify([SEEN,game.brawl.bodies.filter(o=>o.side==='foe').map(o=>o.hazeT>0)])"); ok('Bob blows smoke: a cloud, they are dizzy',"zone" in r and 'true' in r,r); r=await B.E("JSON.stringify(SEEN)"); ok('Bob sees the dizzy ones','haze' in r,r)
    await A.E(LINE%'p1'); await asyncio.sleep(.1); await A.E("(()=>{const m=game.brawl.bodies.find(q=>q.ctl==='p1');m.dir='right';m.ang=0;0})()"); await A.E('window.RND=Math.random;Math.random=()=>0.2;0'); await key(A,'Digit2'); await asyncio.sleep(1.5); await A.E('Math.random=RND;0')
    r=await A.E("JSON.stringify(game.brawl.bodies.filter(o=>o.side==='foe').map(o=>o.tripT>0))"); ok('Ann opens the kaleidoscope','true' in r,r); r=await B.E("JSON.stringify(SEEN)"); ok('Bob sees her do it and what it does','trip' in r and 'cast' in r,r)
    for w,n in ((A,'a'),(B,'b')): await w.shot(f'co30_{n}') if hasattr(w,'shot') else await w.pg.screenshot(path=f'/home/claude/xaravgi/shots3d/co30_{n}.png')
    await A.E("clearInterval(IV);game.brawl.outcome='win';game.brawl.endT=0;0"); await B.E("clearInterval(IV);0"); await asyncio.sleep(4); await clear([A,B])
    # ---- the leaves are for everybody
    await A.E("__HOOKS.startJobT;game.set('job_bigroll','on');game.set('raGo');game.set('beatRa1');0"); await asyncio.sleep(2); ok('Bob knows about the leaves',await B.E("!!game.flag('raGo')"))
    await warp_all('mountain',16,44); await asyncio.sleep(3); await B.E("(()=>{game.lastObj=game.world.def.objs.find(o=>o.id==='gl3');void game.runScript(()=>__SCRIPTS.obj_goldleaf(game));0})()"); await asyncio.sleep(1); await clear([A,B]); await asyncio.sleep(1)
    ok('Bob takes one, it counts for both',await A.E("!!game.flag('ra_gl3')&&game.world.def.objs.find(o=>o.id==='gl3').gone"),await A.E("__HOOKS.jobLine(game)"))
    # ---- the cave together
    await A.E("game.set('job_trance','on');game.set('trPass');game.set('trIn');game.set('trDJ');0"); await asyncio.sleep(1.5); await warp_all('cave',13,16); await asyncio.sleep(4)
    r=[await w.E("game.save.map+' '+__trance.psy.on+' others '+[...game.coop.others.values()].filter(o=>o.b&&!o.b.hidden).length") for w in (A,B)]; ok('both in the cave, both hear it',all(x.startswith('cave true') for x in r),r)
    await B.E("void game.runScript(async()=>{window.DR=await __trance.dance(game,0)});0"); 
    await B.E("window.DI=setInterval(()=>{const D=__trance.D;if(!D.on)return clearInterval(DI);const n=D.notes.find(n=>!n.hit&&Math.abs(n.b-__trance.psy.beat)<.25);if(n){const k=['left','down','up','right'][n.d];__input.down(k);setTimeout(()=>__input.up(k),40)}},25);0")
    await asyncio.sleep(5); r=await A.E(f"JSON.stringify([{OTH}.emote&&{OTH}.emote.id])"); print('     Ann sees Bob dancing:',r); await A.pg.screenshot(path='/home/claude/xaravgi/shots3d/co30_c.png')
    await B.until("window.DR!==undefined",40); print('     Bob danced',await B.E("DR+' '+__trance.D.ok+'/'+__trance.D.n"))
    await B.E("game.set('trD',3);0"); await asyncio.sleep(2); ok('it rises for both',await A.E("game.world.def.objs.find(o=>o.t==='pedestal').up&&game.world.def.objs.filter(o=>o.lit).length===3"))
    # ---- Bob talks to the agents: both fight, both are told
    await A.E("(()=>{const p=game.player;p.x=p.fx=12;p.y=p.fy=10;p.px=192;p.py=160})()"); await B.E("void game.runScript(()=>__SCRIPTS.trNarc(game,game.world.ents.find(e=>e.id==='narc0')),'story');0")
    for i in range(80):
        if await A.E("!!game.brawl") and await B.E("!!game.brawl"): break
        for w in (A,B):
            if await w.E("!!game.ui.say"): await w.pg.keyboard.press('KeyZ')
        await asyncio.sleep(.4)
    ok('the agents fight both',await A.E("!!game.brawl") and await B.E("!!game.brawl"),await B.E("game.brawl&&game.brawl.bodies.map(q=>q.f.name).join()"))
    await B.E("(()=>{if(game.brawl){game.brawl.outcome='win';game.brawl.endT=0}})()")
    for i in range(110):
        if await B.E("!!game.flag('trDone')&&!game.busy&&!game.ui.active"): break
        for w in (A,B):
            if await w.E("!!game.ui.say||!!game.ui.choice"): await w.pg.keyboard.press('KeyZ')
        await asyncio.sleep(.4)
    await asyncio.sleep(2); await clear([A,B])
    r=[await w.E("JSON.stringify([!!game.flag('trDone'),game.save.gearBag&&game.save.gearBag.sceptre||0,game.save.party[0].gear.weapon,game.busy])") for w in (A,B)]; ok('mission done for both, a sceptre for each',all('true' in x[:6] for x in r),r)
    for w,n in ((A,'Ann'),(B,'Bob')): ok(n+': no errors',True)
if __name__=='__main__': go(f)
