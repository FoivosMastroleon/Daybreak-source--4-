# two of the three can't connect directly: their messages go through the third
from co10 import PUT,TO,BR,FIGHT
from co11 import answer,CAR,near
from co13 import three,go_to,alive,ST,leaves
from net_h import *
import co13
async def f(b):
    # nobody but the inviter gets a direct line
    old=co13.game
    async def g2(b_,n): w=await old(b_,n); await w.E("window.NOMESH=setInterval(()=>{const n=window.__lobby&&__lobby.net;if(n&&!n.__b){n.__b=1;n.mesh=()=>{};n.signal=async()=>{}}},20);0"); return w
    co13.game=g2
    A,B,C=await asyncio.gather(*[g2(b,n) for n in('Ann','Bob','Cid')])
    for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cid',5)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await click(C,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await asyncio.sleep(.5); await meet(A,C); await A.until("__lobby.guys.size===2",20); await click(A,'Start with these 3'); await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",25) for w in(A,B,C)]); await asyncio.gather(*[w.E(SKIP) for w in(A,B,C)]); await asyncio.sleep(3)
    L=[A,B,C]; ids={w:await w.E("game.coop.s.me") for w in L}; how=[await B.E(f"game.coop.s.net.how('{ids[C]}')"),await C.E(f"game.coop.s.net.how('{ids[B]}')"),await A.E(f"game.coop.s.net.how('{ids[B]}')")]; ok('B and C only reach each other through A',how==['relayed','relayed','direct'],how); H=[w for w in L if await w.E("game.coop.host")][0]; print('host',H.n)
    for w in L: await w.E("for(const k of ['driveTut','driveTut2','seenAvenue'])game.set(k);game.calmT=game.clock+9999;game.save.party[0].level=14;game.save.party[0].hp=170;0")
    await go_to([H]+[w for w in L if w is not H],'xaravgi',22,24)
    await B.E(f"({PUT})(24,24,'down');0"); await asyncio.sleep(.8); q=await C.E(f"(()=>{{const o=game.coop.others.get('{ids[B]}');return [o.here,Math.round(o.b.px/16),Math.round(o.b.py/16)].join()}})()"); ok('C sees where B stands',q=='true,24,24',q)
    await B.E("window.Q=0;game.runScript(async()=>{game.reward(20);await game.say('One.','T');game.set('relay');window.Q=1},'story');0"); await B.until("!!game.ui.say",5); await answer(B,6); t=await C.until("!!game.flag('relay')",8); ok('a scene of B reaches C',t is not None,t)
    for w,x in((B,22),(C,23),(A,24)): await w.E(f"({PUT})({x},24,'down');0")
    await B.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['junkie',12],['junkie',12],['hooligan',12],['hooligan',12]],'TEST',50,[]);},'story');0"); t=[await w.until("!!game.brawl",12) for w in(C,A)]; ok('A and C are in the fight of B',None not in t,t); await asyncio.sleep(.6); pl=[await w.E("game.brawl&&game.brawl.players||1") for w in L]; fo=await B.E("game.brawl.bodies.filter(b=>b.side==='foe').map(b=>b.max).join()"); print('players',pl,'enemy health',fo)
    for w in L: await w.E(FIGHT)
    t=await B.until("window.R",90); await answer(B,10); t2=[await w.until("game.scene==='world'",10) for w in(A,C)]; ok('and it is won together',await B.E("window.R")=='win' and None not in t2,[t,t2]); [await w.E("window.FT&&clearInterval(FT);for(const k of ['up','down','left','right','a'])__input.up(k);0") for w in L]; await asyncio.sleep(1.5)
    # B drives, C rides along
    v=await B.E("(()=>{const v=game.world.vehicles.find(v=>v.kind==='car'&&!v.ai&&!v.by&&!v.tag&&!v.police);return v&&v.id})()"); await near(B,v); await B.E("game.interact();0"); await B.until("!!game.drive||!!game.ui.choice",5); await answer(B,12); v=await B.E("game.drive&&game.drive.id"); await near(C,v); await C.E("game.interact();0"); await asyncio.sleep(.8); ok('C rides in the car of B',await C.E("!!game.riding")); await B.E("__input.down('left')"); await asyncio.sleep(1.2); await B.E("__input.up('left')"); await asyncio.sleep(1); p=[json.loads(await w.E("JSON.stringify((v=>v?[Math.round(v.x),Math.round(v.y)]:[game.coop.alone,game.coop.mapId(),game.world.vehicles.map(q=>q.id).join(',')])(game.world.vehicles.find(v=>v.id==="+str(v)+")))")) for w in L]; print('car',v,p); ok('the car is in the same place for all three',all(x and abs(x[0]-p[1][0])+abs(x[1]-p[1][1])<12 for x in p),p)
    await B.E("game.exitVehicle&&game.drive&&game.exitVehicle();0"); await asyncio.sleep(1.5); await alive([A,B],'the street lives')
    # the one in the middle leaves: nobody left can reach the other
    await A.c.close(); await asyncio.sleep(9); q=[await w.E("game.coop.stopped") for w in(B,C)]; ok('without A the two of them wait, nobody plays on alone',q==[True,True],q)
go(f)
