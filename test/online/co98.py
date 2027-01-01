# one player has the city in one piece, the other one has separate areas: both ways round, on foot, at the wheel and in the other man's car
import asyncio,json
from net_h import *
from co90 import ENT,CARS,PIC,two,same,cmp,put,walk
from co30 import clear
async def key(w,k,to,t=9):
    await w.E("window.FD=0;clearInterval(window.FI);window.FI=setInterval(()=>{FD=Math.max(FD,game.fade)},16);0"); await w.E(f"__input.down('{k}');0"); r=await w.until(f"game.coop.mapId()==='{to}'",t); await w.E(f"__input.up('{k}');0"); await w.until("game.fade===0&&!game.busy",6); return r is not None,round(await w.E("FD"),2)
CAR="(()=>{const v=__near.newVehicle({kind:'car',x:%s*16,y:7.8*16,ang:0,color:'#d02020'});game.world.vehicles.push(v);game.enterVehicle(v)})()"
RED="[game.world,...__near.near(game).map(n=>n.w)].flatMap(w=>w.vehicles).filter(v=>v.color==='#d02020').length"
async def f(b):
    A,B=await two(b); G=[A,B]; H,C=(A,B) if await A.E("game.coop.host") else (B,A)
    for w in G: await w.E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','metMe','obj','driveTut','driveTut2'])game.set(k);0")
    for name,P,O in (('host apart',H,C),('guest apart',C,H)):   # P has separate areas, O has one piece
        print('=====',name); await P.E("__near.choose(false)"); await O.E("__near.choose(true)")
        await warp_all('xaravgi',48,7,'right'); await asyncio.sleep(1.5); await clear(G)
        ok('only one area is awake for him',await P.E("__near.near(game).length===0&&__near.apart()")); ok('and the whole street for the other one',await O.E("__near.near(game).length>0&&!__near.apart()")); await cmp(H,C,'xaravgi','same people and cars')
        await put(P,51,8); await put(O,50,7); r=await key(P,'right','stadium'); ok('he walks through the border, with the black in between',r[0] and r[1]>.9,r); await asyncio.sleep(1); ok('my friend next door still sees him',await O.E("[...game.coop.others.values()][0].here&&![...game.coop.others.values()][0].b.hidden"))
        r=await key(O,'right','stadium'); ok('the other one just walks on',r[0] and r[1]==0,r); await asyncio.sleep(1.2); await clear(G); await cmp(H,C,'stadium','together again'); ok('they see each other',all([await w.E("[...game.coop.others.values()][0].here") for w in G])); print('     ',[await w.E(PIC) for w in G])
        # at the wheel, with the other one next to him
        for D,Q,what in ((P,O,'the driver has separate areas'),(O,P,'the passenger has separate areas')):
            await warp_all('xaravgi',48,7,'right'); await asyncio.sleep(1.2); await clear(G); await D.E(CAR%52); await asyncio.sleep(.8)
            await put(Q,52,9); await Q.E(f"game.ride({json.dumps(await D.E('game.me'))});0"); await asyncio.sleep(.6); ok(what+': he sits next to him',await Q.E("!!game.riding&&!!game.wheels"))
            r=await key(D,'right','stadium',12); ok('they drive over the border',r[0],r); got=await Q.until("game.coop.mapId()==='stadium'&&game.fade===0&&!!game.wheels",8); ok('both in the car, on the other side',got is not None and await D.E("!!game.drive"),(await Q.E("[game.coop.mapId(),game.riding,!!game.wheels]"),await D.E("[game.coop.mapId(),!!game.drive]"))); await asyncio.sleep(.8); n=[await w.E(RED) for w in G]; ok('one red car',n==[1,1],n)
            await Q.E("game.getOut?.();0"); await D.E("game.exitVehicle();0"); await asyncio.sleep(.6)
            for w in G: await w.E("if(game.riding){game.riding=null;game.player.hidden=false}for(const q of [game.world,...__near.near(game).map(n=>n.w)])q.vehicles=q.vehicles.filter(v=>v.color!=='#d02020');0")
            await asyncio.sleep(.5)
    # he changes his mind in the middle of it
    await warp_all('xaravgi',48,7,'right'); await asyncio.sleep(1); await C.E("__near.choose(true)"); await asyncio.sleep(1.5); ok('back to one piece, without a stop',await C.E("__near.near(game).length>0")); await H.E("__near.choose(false)"); await C.E("__near.choose(false)"); await asyncio.sleep(1); ok('both apart',all([await w.E("__near.near(game).length===0") for w in G])); await cmp(H,C,'xaravgi','both apart, same street')
    await put(C,51,8); r=await key(C,'right','stadium'); await asyncio.sleep(1.2); ok('he runs the street he is in by himself',await C.E("!game.world.net.pic&&game.world.ents.filter(e=>!e.hidden).length>3"),await C.E(PIC)); await put(H,51,8); await key(H,'right','stadium'); await asyncio.sleep(1.5); await cmp(H,C,'stadium','the host comes after him')
if __name__=='__main__': go(f)
