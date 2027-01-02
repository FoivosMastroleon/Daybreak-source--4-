# 9.3 online: jumping onto things in a friend's fight, a friend's skateboard and his tricks, and the Deep End with a guest who does it all. Names: jump, board, job (early = until they can ride, late = the minute, the hose, the boards)
import sys
from net_h import *
from co21 import two, go_to
from surp91 import BOT
from party91 import to, press, SELF
from radio91 import fight
ME="game.brawl&&game.brawl.bodies.find(q=>q.ctl==='p1')"
MATE="[...game.coop.others.values()][0]"
JS="""window.tk=async(k,ms=60)=>{__input.down(k);await sl(ms);__input.up(k);await sl(40)};window.sl=ms=>new Promise(r=>setTimeout(r,ms));
 window.put93=(x,y,d)=>{const p=game.player;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.dir=d;p.faceA=undefined;p.moving=false;p.z=p.zFrom=0;__haltSk()};
 window.laps=async(stop,n)=>{for(let i=0;i<n&&!stop();i++){if(!game.player.skate){await tk('board');}put93(i%2?24:10,13,i%2?'left':'right');const k=i%2?'left':'right';__input.down(k);__input.down('run');await sl(i<4?700:3100);if(i<4||stop()){await tk('jump');await sl(70);await tk(i%2?'a':'x');await sl(600)}__input.up(k);__input.up('run');await sl(150)}return i_()};window.i_=()=>__skate.S.drill.join();
 window.minute93=async()=>{let n=0;__skate.S.run.t=20;while(__skate.S.run){n++;const k=Math.floor(n/3)%2?'left':'right';if(!game.player.skate)await tk('board');if(n%3===0)put93(k==='left'?24:10,13,k);__input.down(k);await sl(260);await tk('jump');await sl(70);await tk(n%2?'x':'a');await sl(480);__input.up(k)}return game.flag('skBest')};0"""
async def jump(A,B):
    await go_to([A,B],'xaravgi',22,21)
    await A.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['thug',9],['thug',9]],'TEST',50,[]);},'story');0"); await asyncio.gather(*[w.until(f"!!({ME})",20) for w in (A,B)])
    for w in (A,B): await w.E("(()=>{const b=game.brawl;for(const o of b.bodies)if(o.side==='foe'){o.ctl='x';o.inv=99}})()")
    for w,o,n in ((B,A,'Bob'),(A,B,'Ann')):
        r=None
        for t in range(5):
            r=await w.E("""(async(t)=>{const b=game.brawl,m=b.bodies.find(q=>q.ctl==='p1'),w=game.world,L=[];for(const s of new Set(w.shapeAt.flat())){if(s.t!=='bush')continue;const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;for(const [dx,k] of [[1,'right'],[-1,'left']]){const x=dx>0?s.x0-6:s.x1+6;if(b.room(x,cy+4.5)&&b.room(x-dx*6,cy+4.5)&&b.free(x,cy+4.5))L.push([Math.hypot(x-m.x,cy-m.y),x,cy+4.5,k])}}L.sort((a,b)=>a[0]-b[0]);const q=L[t%%L.length];if(!q)return null;m.x=q[1];m.y=q[2];m.mx=m.my=0;await sl(250);__input.down(q[3]);await sl(50);await tk('jump',60);await sl(450);__input.up(q[3]);await sl(700);return [+(m.h||0).toFixed(2),Math.round(q[0]),q[3],Math.round(m.x),Math.round(m.y)]})(%d)"""%t)
            if r and r[0]>.3: break
        ok(f'{n} jumps on a bush in the fight',bool(r) and r[0]>.3,r); me=await w.E("game.coop.s.me"); s=await o.E(f"(()=>{{const b=game.brawl;return b&&b.bodies.filter(q=>q.side==='ally'||q.side==='us'||q.ctl!=='x').map(q=>[q.ctl,+(q.h||0).toFixed(2)])}})()"); ok('and the friend sees him up there',any(q[1]>.3 for q in s),s)
    await B.shot('co93_bush',3); await A.E("(()=>{const b=game.brawl;if(b){b.outcome='win';b.endT=0}0})()"); await asyncio.gather(*[w.until("!game.brawl&&!game.busy",25) for w in (A,B)])
async def board(A,B):
    await go_to([A,B],'xaravgi',26,40)
    for w in (A,B): await w.E("game.devGod=true;game.hitCdT=game.clock+1e6;game.set('skb');0")
    for w,o,n in ((B,A,'Bob'),(A,B,'Ann')):
        await o.E("put93(30,42,'up');0"); await w.E("put93(24,40,'right');0"); await asyncio.sleep(.5); await w.E("tk('board')"); await asyncio.sleep(.4); ok(f"{n} on his board: the friend sees it",await o.E(f"!!{MATE}.b.skate"),await o.E(f"Object.keys({MATE})"))
        await o.E("window.SEE=new Set();clearInterval(window.__se);window.__se=setInterval(()=>{const b=%s.b;if(b.skate){if(b.pushT>0)SEE.add('push');if(b.jumpT>0)SEE.add('ollie');if(b.flipT>0)SEE.add('trick'+b.flipK)}},16);0"%MATE)
        await w.E("(async()=>{__input.down('right');await sl(900);await tk('jump');await sl(70);await tk('x');await sl(700);await tk('jump');await sl(70);await tk('a');await sl(600);__input.up('right')})()"); await asyncio.sleep(.3); s=await o.E("[...SEE]"); ok('pushing, ollie, kickflip, three-sixty: all of it',set(s)>={'push','ollie','trick1','trick2'},s)
        x=await w.E("[game.player.px,game.player.py]"); y=await o.E(f"[{MATE}.b.px,{MATE}.b.py]"); await asyncio.sleep(1); x=await w.E("[game.player.px,game.player.py]"); y=await o.E(f"[{MATE}.b.px,{MATE}.b.py]"); ok('in the same place',abs(x[0]-y[0])<12 and abs(x[1]-y[1])<12,(x,y)); await w.E("tk('board')"); await asyncio.sleep(.5); ok('off again',not await o.E(f"!!{MATE}.b.skate"))
async def job(A,B):
    H=A if await A.E("game.coop.host") else B; G=B if H is A else A
    for w in (A,B): await w.E("for(const k of ['ch1Done','ch2Start','metGiorgio'])game.set(k);0"); await w.E(BOT)
    if 'late' in sys.argv: return await late(G,H)
    await H.E("game.save.time=1440*3+720;0"); await to(G,'xaravgi',20,22,'up'); await asyncio.sleep(1); await press(G,'Talk'); await G.until("game.flag('job_deepend')&&!game.busy",40); ok('the guest takes the job',await H.E("game.flag('job_deepend')")=='active')
    for i,(m,x,y,d) in enumerate((('panorama',34,9,'right'),('avenue',25,5,'up'))):
        await to(G,m,x,y,d); await asyncio.sleep(.6); await G.E("for(const e of game.world.ents)if(e.def&&e.def.ped!==undefined)e.hidden=true;__HOOKS&&0"); await G.E("(()=>{const o=game.maps['%s'].objs.find(q=>q.t==='duckbox');game.lastObj=o;game.runScript(()=>__SCRIPTS.obj_duckbox(game,null))})()"%m); await H.until(f"!!game.flag('sdk{i}')",15); ok(f'duck {i+1}: everybody has it',await H.E(f"!!game.flag('sdk{i}')")); await G.until("!game.busy",15)
    await to(G,'canal',4,6,'up'); await G.E("(async()=>{__input.down('up');await sl(900);__input.up('up')})()"); await G.until(f"({SELF})==='baths'&&!game.busy&&game.fade===0",40); ok('through the grille',await G.E(SELF)=='baths'); await to(H,'canal',4,6,'up'); await H.E("(async()=>{__input.down('up');await sl(900);__input.up('up')})()"); await H.until(f"({SELF})==='baths'&&!game.busy&&game.fade===0",15); ok('the host comes after him',await H.E(SELF)=='baths')
    await to(G,'baths',18,6,'up'); await asyncio.sleep(.4); await press(G,'Talk'); await G.until("game.flag('skLend')&&!game.busy",40); ok('Marge lends everybody a board',await H.E("!!game.flag('skLend')"))
    print(await asyncio.gather(*[w.E("laps(()=>game.flag('skDrill')||game.flag('did_skDrill'),12)") for w in (G,H)])); await asyncio.gather(*[w.until("!!game.flag('skDrill')&&!game.busy",10) for w in (G,H)]); ok('both can ride',await H.E("!!game.flag('skDrill')") and await G.E("!!game.flag('skDrill')"),[await w.E("[game.flag('skDrill'),game.flag('did_skDrill'),i_(),LOG.slice(-3)]") for w in (G,H)])
    await G.shot('co93_hall',3)
    if 'early' not in sys.argv: await late(G,H,False)
async def late(G,H,fresh=True):
    if fresh:
        await H.E("game.set('job_deepend','active');for(const k of ['sdk0','sdk1','skOpen','skMet','skLend','skDrill'])game.set(k);game.coop.persist();0"); await G.until("!!game.flag('skDrill')",8); await asyncio.gather(*[to(w,'baths',10,20) for w in (G,H)])
    for w in (G,H): await w.E("game.player.skate&&tk('board')"); await to(w,'baths',18 if w is G else 19,6 if w is G else 5,'up' if w is G else 'left'); await asyncio.sleep(.3); await w.E("PICK.push(0);0"); await press(w,'Talk'); await w.until("!!__skate.S.run",20)
    print(await asyncio.gather(*[w.E("minute93()") for w in (G,H)])); await asyncio.gather(*[w.until("!!game.flag('skHose')&&!game.busy",40) for w in (G,H)]); ok('both had their minute: the hose comes',await H.E("!!game.flag('skHose')") and await G.E("!!game.flag('skHose')"),[await w.E("[game.flag('skRun'),game.flag('did_skRun'),game.flag('skBest'),LOG.slice(-3)]") for w in (G,H)])
    for w in (G,H): await w.E("game.player.skate&&tk('board')")
    await to(H,'baths',6,18,'down'); await to(G,'baths',4,19,'down'); await asyncio.sleep(.6); await press(G,'Talk'); await fight(G,25); await G.until("game.flag('job_deepend')==='done'&&!game.busy",50); ok('done',await H.E("game.flag('job_deepend')")=='done',await G.E("LOG.slice(-4)")); ok('the guest has his board',await G.E("!!game.flag('skb')"))
    await to(H,'baths',18,6,'up'); await asyncio.sleep(.4); await press(H,'Talk'); await H.until("!!game.flag('skb')",20); ok('and the host gets his from Marge',await H.E("!!game.flag('skb')"),await H.E("LOG.slice(-3)"))
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;0"); await w.E(JS)
    P={'jump':jump,'board':board,'job':job}
    for k in ([k for k in P if k in sys.argv] or P): await P[k](A,B)
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
