# eating (V) and the tricks of the special weapons, on the street and in a fight: alone, with a crew, and two players
from net_h import *
import sys
from co21 import two, go_to
from co35 import key
N="for(const e of game.world.ents)if(e.id!=='__v'){e.hidden=true}"
# somebody stands [d] tiles to the right of me: w = 'pass' somebody of the street, 'kid', 'story'
VIC="(([d,ped,look])=>{const p=game.player,w=game.world,e=w.ents.find(e=>e.def&&e.def.ped!==undefined&&!e.id.startsWith('cop')&&!/kid|teen/.test(e.def.look||'')&&!(e.look&&e.look.kind==='dog'));for(const q of w.ents)if(q!==e)q.hidden=true;Object.assign(e,{hidden:false,busy:false,seat:null,panic:0,dead:false,downT:0,hits:0,dmg:0,mad:null,dazeT:0,emote:null,walk:null,wanderT:99,moving:false,x:p.x+d,y:p.y,px:(p.x+d)*16,py:p.y*16,fx:p.x+d,fy:p.y,z:0});e.def.roam=0;window.__e=e;p.dir='right';p.faceA=0;p.faceDir='right';return e.id})"
ARM="(id=>{const f=game.save.party[0];f.gear.weapon=id;game.artCd[0]=game.artCd[1]=0;game.wanted=0;0})"
HP="game.save.party.map(f=>Math.round(f.hp))"
async def street(w,x=22,y=20):
    await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.moving=false;game.save.time=12*60;game.calmT=game.clock+9999;0}})()")
async def eating(w,crew,tag):
    await street(w); await w.E("(()=>{const p=game.save.party;p.forEach(f=>f.hp=9999);p.forEach(f=>f.hp=30);game.save.bag={koulouri:5};game.player.eatT=0;0})()")
    a=await w.E(HP); await key(w,'y'); await asyncio.sleep(.25); b=await w.E(HP); n=await w.E("game.save.bag.koulouri"); f=await w.E("__arts.S.me&&__arts.S.me.floaters.map(f=>f.text).join()"); sm=await w.E("game.player.smokeT>0&&game.player.smokeKind")
    ok(tag+'V on the street feeds you',b[0]>a[0] and n==4,(a,b,n)); ok(tag+'the number and the hand to the mouth',bool(f) and '+' in f and sm=='food',(f,sm)); ok(tag+'nobody else got it',b[1:]==a[1:],(a,b))
    await key(w,'y'); ok(tag+'he is still chewing',await w.E("game.save.bag.koulouri")==4)
    if crew:
        await w.E("(()=>{const f=game.save.party[0];f.hp=9999;game.player.eatT=0;0})()"); await w.E("game.save.party[0].hp=__data.statOf(game.save.party[0],'hp');0"); a=await w.E(HP); await key(w,'y'); b=await w.E(HP); ok(tag+'you are fine: it goes to the one who is hurt',b[1]>a[1] and await w.E("game.save.bag.koulouri")==3,(a,b))
    await w.E("game.save.party.forEach(f=>f.hp=__data.statOf(f,'hp'));game.player.eatT=0;0"); n=await w.E("game.save.bag.koulouri"); await key(w,'y'); ok(tag+'nobody is hurt: nothing is wasted',await w.E("game.save.bag.koulouri")==n)
    await w.E("game.save.party[0].hp=30;game.save.bag={};0"); await key(w,'y'); ok(tag+'no food: nothing happens',(await w.E(HP))[0]==30)
    # the bag
    await w.E("game.save.bag={koulouri:2};0"); await w.E("void game.useEntry&&0"); a=await w.E(HP); await key(w,'inv'); await w.until("!!game.ui.choice",4); await key(w,'a'); await asyncio.sleep(.3)
    if await w.E("!!game.ui.choice&&/^MARS/.test(game.ui.choice.opts[0])"): await key(w,'a'); await asyncio.sleep(.3)
    b=await w.E(HP); ok(tag+'the bag heals too',b[0]>a[0] and await w.E("game.save.bag.koulouri")==1,(a,b,await w.E("game.save.bag.koulouri")))
    for _ in range(12):
        if not await w.E("game.ui.active||game.busy||!!game.pause"): break
        await key(w,'a' if await w.E("!!game.ui.say") else 'b'); await asyncio.sleep(.2)
    ok(tag+'the bag closes again',not await w.E("game.ui.active||game.busy||!!game.pause"))
async def tricks(w,tag,host=True):
    for arm,i,want in (('bigblunt',0,'hit'),('bigblunt',1,'daze'),('sceptre',0,'daze'),('sceptre',1,'hit'),('starcaller',0,'hit'),('starcaller',1,'hit')):
        await w.until("!game.busy&&!game.brawl&&game.fade===0",6); await street(w); await w.E(f"({ARM})('{arm}')"); vid=await w.E(f"({VIC})([{2 if i else 4}])")
        await w.E("window.__was=[];window.__iv&&clearInterval(window.__iv);window.__iv=setInterval(()=>{const e=__e;if(e.dazeT>0)__was.push('daze');if(e.hits>0||e.downT>0||e.dmg>0||e.panic>0)__was.push('hit')},15);0")
        await key(w,'art%d'%(i+1)); c=await w.E("[game.player.castT>0,game.artCd[%d]]"%i); await w.until("__was.includes('%s')"%want,5)
        got=await w.E("[...new Set(__was)]"); ok(f'{tag}{arm} {i+1} on the street: started, gets ready again, and finds him',c[0] and c[1]>1 and want in got,(c,got))
        await key(w,'art%d'%(i+1)); c2=await w.E("game.artCd[%d]"%i); ok(f'{tag}{arm} {i+1}: not twice',c2<c[1],(c,c2)); await w.E("if(game.brawl){game.brawl.outcome='win';game.brawl.endT=0};0")
        if want=='hit': await asyncio.sleep(1.2)
async def solo(b,crew):
    w=await game(b,'solo%d'%crew); tag='with Tank: ' if crew else 'alone: '; await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.clean&&game.clean();game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','ch2Start','tip_card'])game.set(k);game.loadMap('xaravgi',22,20,'down');game.fade=0;0})()"); await asyncio.sleep(1)
    if crew: await w.E("game.addTamaloo();game.placeFollower();0")
    await w.E(SKIP); await eating(w,crew,tag); await w.E("game.save.party[0].level=14;0")
    if not crew:
        await tricks(w,tag)
        # without a special weapon, in a car, in a shape: nothing
        await w.E(f"({ARM})('');0"); await key(w,'art1'); ok('bare hands: nothing',await w.E("!(game.player.castT>0)&&game.artCd[0]===0"))
        await street(w); await w.E(f"({ARM})('bigblunt')"); await w.E(f"({VIC})([4])"); await w.E("(()=>{const e=__e;e.def={...e.def,ped:undefined,name:'Somebody'};e.hits=0;e.hurtT=0;0})()"); await key(w,'art1'); await asyncio.sleep(1.2); ok('people of the story are left alone',await w.E("!(__e.hurtT>0)&&!(__e.downT>0)&&!__e.slapped"),await w.E("[__e.hurtT,__e.downT,__e.slapped,__e.dead]"))
    # into a fight: the time it needs goes with you, both ways
    await w.until("!game.busy&&!game.brawl",8); await street(w); await w.E(f"({ARM})('sceptre')"); await w.E("for(const e of game.world.ents)e.hidden=true;0"); await key(w,'art2'); await asyncio.sleep(.8); c=await w.E("game.artCd[1]")
    await w.E("void game.runScript(()=>game.startBattle([['thug',3]],undefined,0,[],{street:true}));0"); await w.until("!!game.brawl",6); await w.E("game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.f.hp=9999;q.max=9999;q.cd=99}});0"); k=await w.E("[game.brawl.bodies[0].artCd[1],game.artCd[1]]"); ok(tag+'the fight starts: the trick is not ready again for free',0<k[0]<=c and k[0]==k[1],(c,k))
    await w.E("game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.x+=0}});game.artCd[0]=0;0"); await w.until("game.brawl.bodies[0].state==='idle'",4); await key(w,'art1'); c=await w.E("game.artCd[0]"); ok(tag+'and it works in the fight as before',c>0,c)
    await w.E("(()=>{const b=game.brawl.bodies[0];b.f.hp=20;b.eatT=0;b.state='idle';b.inv=9;game.save.bag={koulouri:3};game.brawl.bag=game.save.bag;0})()"); await key(w,'y'); r=await w.E("[game.brawl.bodies[0].f.hp,game.save.bag.koulouri,game.brawl.bodies.filter(b=>b.side==='ally').length]"); ok(tag+'hurt in a fight: the button feeds you',r[0]>20 and r[1]==2 and r[2]==1,r)
    if crew: await w.E("(()=>{const b=game.brawl.bodies[0];b.f.hp=b.max;0})()"); await key(w,'y'); await asyncio.sleep(.4); ok('at full health it calls Tank',await w.E("game.brawl.bodies.filter(b=>b.side==='ally').length")==2)
    await w.E("game.brawl.outcome='win';game.brawl.endT=0;0"); await w.until("!game.brawl",8); ok(tag+'after the fight it still counts down',await w.E("game.artCd[0]>=0&&game.artCd[1]>0"),await w.E("game.artCd"))
    await w.pg.close()
async def again(b):
    """DMT can be had again: the door every day, the drain dealer, the Mad Hippy. And a vending machine: use it now"""
    w=await game(b,'again'); await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.clean&&game.clean();game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','ch2Start','tip_card'])game.set(k);game.loadMap('xaravgi',22,20,'down');game.fade=0;game.save.bag={};game.save.money=5000;0})()"); await asyncio.sleep(1); await w.E(SKIP)
    # answers: whatever is in __pick, else the last one
    await w.E("""(()=>{window.__pick=[];window.__saw=[];const c0=game.ui.choose.bind(game.ui);game.say=async()=>{};game.ui.choose=async(o,x)=>{__saw.push(o.join('|'));const k=__pick.length?__pick.shift():null,i=k===null?-1:o.findIndex(q=>q.includes(k));return i<0?o.length-1:i};game.ask=async(t,o)=>game.ui.choose(o)})()""")
    run_=lambda n,p:w.E(f"(async()=>{{__pick={p};__saw.length=0;await __SCRIPTS['{n}'](game,null);return [game.save.bag.dmt||0,__saw.join(' / ')]}})()")
    r=await run_('undeal','[]'); ok('the drain dealer says nothing about it before you know it','DMT' not in r[1],r)
    a=await run_('obj_lonedoor','["LOOK"]'); b1=await run_('obj_lonedoor','[]'); await w.E("game.save.bag.dmt=0;game.set('doorDay',game.day-1);0"); c=await run_('obj_lonedoor','[]'); ok('the door: three, nothing more that day, two the next day',(a[0],b1[0],c[0])==(3,3,2),(a,b1,c))
    r=await run_('undeal','["DMT"]'); ok('the drain dealer sells it now',r[0]==3,r); await w.E("game.set('trDone');0"); r=await run_('madhippy','["ROAD","DMT"]'); ok('and the Mad Hippy',r[0]==4,r)
    r=await w.E("(async()=>{Math.random=()=>.5;game.lastObj={v:0};const f=game.save.party[0];f.hp=20;const o=[];__pick=['Water','USE'];await __SCRIPTS.obj_vending(game,null);o.push(f.hp,game.save.bag.water||0);__pick=['Water','KEEP'];await __SCRIPTS.obj_vending(game,null);o.push(f.hp,game.save.bag.water||0);f.hp=9999;f.hp=__data.statOf(f,'hp');__pick=['Water','USE'];await __SCRIPTS.obj_vending(game,null);o.push(game.save.bag.water||0);return o})()"); ok('vending machine: used at once, kept, and kept when nobody is hurt',r[0]>20 and r[1]==0 and r[2]==r[0] and r[3]==1 and r[4]==2,r)
    await w.pg.close()
async def online2(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;0")
    await go_to([A,B],'xaravgi',22,20); await asyncio.sleep(1)
    host=A if await A.E("game.coop.host") else B; guest=B if host is A else A; print('host',host.n)
    for w,t in ((host,'host: '),(guest,'guest: ')): await eating(w,False,t)
    await guest.E("game.save.party[0].hp=30;game.save.bag={koulouri:2};game.player.eatT=0;0"); await street(guest,24,20); await street(host,21,20); await key(guest,'y'); m=await host.until("[...game.coop.others.values()].some(o=>o.b.smokeT>0&&o.b.smokeKind==='food')",2); ok('the friend sees him eat',m is not None,m)
    for w,o,t in ((host,guest,'host: '),(guest,host,'guest: ')):
        for arm,i,want in (('bigblunt',0,'hit'),('sceptre',1,'hit'),('starcaller',1,'hit')):
            for q in (w,o): await q.until("!game.busy&&!game.brawl&&game.fade===0",8)
            await street(w); await street(o,20,22); await w.E(f"({ARM})('{arm}')"); await asyncio.sleep(.4)
            # the people belong to the host: he puts one in front of whoever throws
            vid=await host.E("(([x,y])=>{const p=game.player,s=[p.x,p.y];p.x=x;p.y=y;const id=("+VIC+f")([{2 if i else 4}]);[p.x,p.y]=s;return id}})([22,20])"); await asyncio.sleep(.6)
            await host.E("window.__was=[];window.__iv&&clearInterval(window.__iv);window.__iv=setInterval(()=>{const e=__e;if(e.dazeT>0)__was.push('daze');if(e.hits>0||e.downT>0||e.dmg>0||e.panic>0)__was.push('hit')},15);0")
            await o.E("window.__pal=0;window.__pi&&clearInterval(window.__pi);window.__pi=setInterval(()=>{const a=__arts.S.pals;if(a&&(a.proj.length||a.zones.length||a.rocks.length||a.floaters.length))__pal=1},15);0")
            await w.E("game.player.dir='right';game.player.faceA=0;game.player.faceDir='right';0"); await key(w,'art%d'%(i+1)); r=await host.until("__was.includes('%s')"%want,6); s=await o.until("__pal===1",2)
            ok(f'{t}{arm} {i+1} finds him, at the host',r is not None,(vid,await host.E("[...new Set(__was)]"))); ok(f'{t}{arm} {i+1}: the friend sees it fly',s is not None)
            if i==1 and arm=='sceptre' : await o.shot('co96_pal_'+t[:4].strip(' :'),4)
            await asyncio.sleep(1.2)
            for q in (w,o): await q.E("if(game.brawl){game.brawl.outcome='win';game.brawl.endT=0};0")
            await asyncio.sleep(1)
async def f(b):
    a=sys.argv[1:]; L=[]
    if not a or 'solo' in a: L+=[solo(b,0),solo(b,1),again(b)]
    if not a or 'net' in a: L+=[online2(b)]
    await asyncio.gather(*L)
if __name__=='__main__': go(f)
