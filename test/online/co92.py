# three players: the host leaves while they stand in different areas next to each other. Another one takes over all of it, nobody jumps, nothing goes black
import asyncio,json
from net_h import *
from co90 import ENT,CARS,PIC,same,cmp,put,walk
from co30 import clear
async def f(b):
    A,B,C=L=await asyncio.gather(*[game(b,n) for n in('Ann','Bob','Cid')])
    for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cid',5)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await click(C,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await asyncio.sleep(.5); await meet(A,C); await A.until("__lobby.guys.size===2",20); await A.pg.locator('#coop button',has_text='Start with these').first.click()
    await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",25) for w in L]); await asyncio.gather(*[w.E(SKIP) for w in L])
    for w in L: await w.E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','metMe','obj','driveTut','driveTut2'])game.set(k);game.calmT=game.clock+9999;0")
    await warp_all('xaravgi',47,7,'right'); await asyncio.sleep(2); await clear(L); H=[w for w in L if await w.E("game.coop.host")][0]; G,K=[w for w in L if w is not H]
    await put(G,49,8); await put(K,48,9); await put(H,46,7); await asyncio.sleep(1); r=await walk(G,K,'right','stadium'); print('walk',r[:5]); await clear(L); print([await w.E(PIC) for w in L])
    for m in ('xaravgi','stadium'): await cmp(H,G,m,'three: host and guest'); await cmp(H,K,m,'three: host and the other guest')
    await K.E("(()=>{const v=__near.newVehicle({kind:'car',x:42*16,y:7.8*16,ang:0,color:'#d02020'});game.world.vehicles.push(v);game.enterVehicle(v)})()"); await asyncio.sleep(1.5); ok('the other guest sees the car next door',await G.E("(()=>{const n=__near.near(game).find(n=>n.id==='xaravgi');return !!n&&n.w.vehicles.some(v=>v.color==='#d02020'&&v.who)})()"))
    e0=[await w.E(ENT('stadium')) for w in (G,K)]; x0=await K.E(ENT('xaravgi')); [await w.E("window.FD=0;window.FI=setInterval(()=>{FD=Math.max(FD,game.fade)},16);0") for w in (G,K)]
    await H.c.close(); t=await G.until("game.coop.host",25) if False else None
    for _ in range(200):
        hs=[w for w in (G,K) if await w.E("game.coop.host&&!game.coop.stopped")]
        if hs: break
        await asyncio.sleep(.1)
    N=hs[0]; M=K if N is G else G; await asyncio.sleep(.3); e1=await N.E(ENT('stadium')); r=same(e0[0],e1,60); ok('a new host, everybody where he was',r[0]>=r[1]-2,(N.n,r)); r=same(x0,await N.E(ENT('xaravgi')),60); ok('in the other area too',r[0]>=r[1]-4,r)
    await asyncio.sleep(2.5); print([await w.E(PIC) for w in (G,K)]); ok('nothing went black',await G.E("FD")==0 and await K.E("FD")==0); ok('still in the car',await K.E("!!game.drive"))
    for m in ('xaravgi','stadium'): await cmp(N,M,m,'the two that are left')
    ok('one red car for both',await N.E("[game.world,...__near.near(game).map(n=>n.w)].flatMap(w=>w.vehicles).filter(v=>v.color==='#d02020').length")==1 and await M.E("[game.world,...__near.near(game).map(n=>n.w)].flatMap(w=>w.vehicles).filter(v=>v.color==='#d02020').length")==1)
    await K.E("__input.down('right');0"); await K.until("game.coop.mapId()==='stadium'",5); await K.E("__input.up('right');0"); await asyncio.sleep(1.5); await clear([G,K]); ok('and he drives on into the next one',await K.E("game.coop.mapId()==='stadium'&&!!game.drive&&FD===0")); await cmp(N,M,'stadium','at the end')
go(f)
