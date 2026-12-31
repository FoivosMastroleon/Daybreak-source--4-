from net_h import *
async def f(b):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15); await asyncio.gather(A.E(SKIP),B.E(SKIP)); H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    await H.E("game.runScript(()=>game.warp('xaravgi',22,24,'down'));0"); await G.until("game.coop.mapId()==='xaravgi'&&!game.busy",15); await H.until("!game.busy",10); await asyncio.sleep(1)
    print(await H.E("(()=>{const q=game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.ped!==undefined).sort((a,b)=>Math.hypot(a.px-game.player.px,a.py-game.player.py)-Math.hypot(b.px-game.player.px,b.py-game.player.py))[0];game.runScript(()=>game.startBattle([['junkie',5]],undefined,0,[q],{street:true}));return q.id})()"))
    for i in range(14):
        await asyncio.sleep(2.5); print(await H.E("(()=>{const w=game.brawl;return JSON.stringify([game.scene,game.busy,w&&w.bodies.map(b=>[b.ctl,Math.round(b.x),Math.round(b.y),b.hp??b.f?.hp??b.fighter?.hp]),game.save.party[0].hp])})()"))
        if i==2 and len(sys.argv)>1: await H.shot('c_fightH',2); await G.shot('c_fightG',2)
    print(await H.E("(()=>{const w=game.brawl,o={};for(const k in w)if(typeof w[k]!=='object'&&typeof w[k]!=='function')o[k]=w[k];const b=w.bodies[1],q={};for(const k in b)if(typeof b[k]!=='object'&&typeof b[k]!=='function')q[k]=b[k];return JSON.stringify([game.clock,game.fade,game.coop.stopped,!!game.pause,o,q])})()")); await asyncio.sleep(1); print(await H.E('game.clock'))
go(f)
