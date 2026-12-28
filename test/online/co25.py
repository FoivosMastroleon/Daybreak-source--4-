# online: people who die, phone or come for you, crashes, seats, enchanted things: host and friend
from co21 import two
from net_h import *
import json
MK="""(()=>{const w=game.world;w.ents=w.ents.filter(e=>!(e.def&&e.def.roam)&&!e.id.startsWith('cop'));for(const c of w.cars)if(c.police)c.gone=true;w.pedMax=0;const mk=(p,x,y)=>{const P=__react.PEDS[p],id='tt'+Math.floor(Math.random()*1e6),e=__react.makeEnt(id,x,y,'down',__react.LOOKS[P.look],{id,x,y,dir:'down',look:P.look,script:'walker',name:P.name,roam:true,ped:p,wander:0});w.ents.push(e);e.busy=true;return id};return [mk(%d,%d,%d),mk(5,%d,%d)]})()"""
async def f(b):
    A,B=await two(b); await warp_all('xaravgi',22,20); await asyncio.sleep(3); ok('together',not await B.E("game.coop.alone"))
    await A.E("setInterval(()=>{game.world.traffic.newT=9},700);0")
    for w,o,n in ((A,B,'host'),(B,A,'friend')):
        await A.E("game.save.wanted=0;game.law.hold=0;window.R0=window.R0||Math.random;0"); await asyncio.sleep(.5)
        ids=await A.E(MK%(5,24,20,20,20)); await asyncio.sleep(.8)
        await A.E("(()=>{const e=game.world.ents.find(e=>e.id==='%s');e.busy=false;e.panic=5;e.dmg=9;Math.random=()=>.2})()"%ids[0]); await A.E("(()=>{const e=game.world.ents.find(e=>e.id==='%s');e.x=e.fx=24;e.y=e.fy=20;e.px=24*16;e.py=20*16;e.moving=true;e.t=0;e.speed=.01;e.busy=false;const q=game.world.ents.find(e=>e.id==='%s');q.busy=false;q.wanderT=9})()"%(ids[0],ids[1])); await asyncio.sleep(.3)
        await w.E("(()=>{const p=game.player,e=game.world.ents.find(e=>e.id==='%s');p.px=e.px-13;p.py=e.py;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.dir='right';p.faceA=undefined;p.moving=false;__punch.punch(game)})()"%ids[0])
        t=await A.until("(game.world.ents.find(e=>e.id==='%s')||{}).dead"%ids[0],4); await A.E("Math.random=R0;0"); ok(n+' hits too hard: he is dead',t is not None)
        t=await B.until("(game.world.ents.find(e=>e.id==='%s')||{}).downT>5"%ids[0],3); ok(n+': both see him lying there',t is not None)
        print('W',await A.E("JSON.stringify((e=>e&&[e.x,e.y,e.busy,e.panic,e.hidden,e.callT,!!e.away])(game.world.ents.find(e=>e.id==='%s')))"%ids[1]))
        t=await A.until("(game.world.ents.find(e=>e.id==='%s')||{}).callT>0||game.wanted>=2"%ids[1],3); ok(n+': a witness phones',t is not None)
        t=await A.until("game.wanted>=2",9); q=await B.until("game.wanted>=2",3); ok(n+': two stars for both',None not in (t,q),[await x.E('game.wanted') for x in (A,B)])
        l=await B.until("!!game.law.last",3); ok(n+': both know where they are looking',l is not None)
        await A.E("game.save.wanted=0;game.law.hold=0;0"); await asyncio.sleep(.8)
        # glow
        await w.E("(()=>{const p=game.save.party[0];p.gear=Object.assign({},p.gear,{weapon:'bat',outfit:'leather'});p.ench={bat:{k:'star',n:5},leather:{k:'moon',n:4}}})()")
        t=await o.until("[...game.coop.others.values()].some(q=>q.b.glow&&q.b.glow.w==='star'&&q.b.glow.b==='moon')",4); ok(n+': his friend sees him glow',t is not None)
        # swings and a couch: he sits there, and the other place is free
        await w.E("(()=>{const o=game.world.def.objs.find(o=>o.t==='swings');const p=game.player;p.x=p.fx=o.x+1;p.y=p.fy=o.y+2;p.px=p.x*16;p.py=p.y*16;p.moving=false;game.lastObj=o;game.set('swingJoke');__SCRIPTS.obj_swings(game)})()")
        t=await w.until("__seat.st==='sit'",8); q=await o.until("[...game.coop.others.values()].some(q=>q.b.sitK>.9)",3); ok(n+': on the swing, his friend sees it',None not in (t,q))
        await o.E("(()=>{const o=game.world.def.objs.find(o=>o.t==='swings');const p=game.player;p.x=p.fx=o.x+1;p.y=p.fy=o.y+3;p.px=p.x*16;p.py=p.y*16;p.moving=false;game.lastObj=o;game.set('swingJoke');__SCRIPTS.obj_swings(game)})()")
        t=await o.until("__seat.st==='sit'",8); d=await A.E("Math.abs(game.player.px-[...game.coop.others.values()][0].b.px)"); ok(n+': two on the swings, a seat each',t is not None and d>12,d)
        for x in (A,B): await x.E("__HOOKS.seatOff(game);0")
        await asyncio.sleep(.6)
        # a crash into a car with somebody in it
        await A.E("Math.random=()=>.6;0"); id=await A.E("(()=>{const w=game.world;const c=w.cars.find(c=>!c.police&&!c.turn&&!c.gone&&c.x>60&&c.y>60&&c.x<700&&c.y<700);c.v=0;c.stun=9;c.dents=1;return c.id})()"); await asyncio.sleep(.5)
        if w is A: await w.E("__react.crash(game,game.world.cars.find(c=>c.id===%d),100);0"%id)
        else: await w.E("game.coop.crash(%d,100);0"%id)
        await asyncio.sleep(.3); await A.E("Math.random=R0;0"); t=await A.until("game.world.ents.some(e=>e.car&&(e.mad||e.callT>0))",3); q=await B.until("game.world.ents.some(e=>e.id.startsWith('drv')&&!e.hidden)",3); ok(n+' crashes into a car: the driver gets out, on both screens',None not in (t,q),[t,q])
        await A.E("(()=>{for(const e of [...game.world.ents])if(e.id.startsWith('drv'))game.world.ents.splice(game.world.ents.indexOf(e),1);game.save.wanted=0})()"); await asyncio.sleep(.6)
    # the friend's enchanted bat works in the host's fight
    await A.E("game.set('fights',9);game.save.party[0].hp=400;game.runScript(()=>game.startBattle([['hooligan',20],['thug',20]],undefined,0,[],{}));0"); await A.until("game.scene==='brawl'",5); p=await A.E("[game.player.px,game.player.py]"); await B.E("(()=>{const p=game.player;p.px=%f+20;p.py=%f;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16)})()"%tuple(p))
    t=await A.until("game.brawl&&game.brawl.bodies.some(b=>b.net&&b.pw.weapon&&b.pw.weapon.k==='star')",8); ok('the friend jumps in, and his bat burns',t is not None)
    await A.E("(()=>{const b=game.brawl,m=b.bodies.find(q=>q.net),f=b.bodies.find(q=>q.side==='foe');f.max=f.f.hp=5000;f.inv=0;m.combo=3;m.state='attack';b.damage(m,f,10,1,m.x,m.y)})()"); t=await A.until("game.brawl.bodies.some(q=>q.burnT>0)",2); r=await B.until("(()=>{const b=game.brawl;return b&&b.floaters.some(f=>f.text[0]==='\\u200b')||window.sawR})()",2); ok('he sets them on fire',t is not None); ok('the friend gets the ring of fire on his screen',r is not None)
    print('BAD',bad)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-features=WebRtcHideLocalIpsWithMdns']); await f(b); await b.close()
if __name__=='__main__': asyncio.run(main())
