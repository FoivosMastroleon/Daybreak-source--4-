# online in one city: over the borders on foot, in a car, as a passenger; who runs which street, handing it over, the police next door, the host leaving
import asyncio,json,sys
from net_h import *; import net_h
from co21 import two
from co30 import clear
PIC="JSON.stringify([game.coop.mapId(),!!(game.world.net&&game.world.net.pic),...__near.near(game).map(n=>n.id+':'+(n.w.net&&n.w.net.pic?1:0))])"
CP="(()=>{const c=__near.city(game.maps).l.get(game.coop.mapId());const p=game.drive||game.player;return [Math.round((game.drive?p.x-8:p.px)+c.x*16),Math.round((game.drive?p.y-8:p.py)+c.y*16)]})()"
OP="(()=>{const o=[...game.coop.others.values()][0],c=__near.city(game.maps).l.get(game.coop.mapId());return [Math.round(o.b.px+c.x*16),Math.round(o.b.py+c.y*16),o.here?1:0,o.b.hidden?1:0,o.map]})()"
def ENT(m): return "(()=>{const w=game.coop.mapId()==='%s'?game.world:(__near.near(game).find(n=>n.id==='%s')||{}).w;if(!w)return null;const r={};for(const e of w.ents)if(!e.hidden&&!e.local)r[e.id]=[Math.round(e.px),Math.round(e.py)];return r})()"%(m,m)
def CARS(m): return "(()=>{const w=game.coop.mapId()==='%s'?game.world:(__near.near(game).find(n=>n.id==='%s')||{}).w;if(!w)return null;const r={};for(const e of w.vehicles)r[e.id]=[Math.round(e.x),Math.round(e.y)];for(const e of w.activeCars())r['c'+e.id]=[Math.round(e.x),Math.round(e.y)];return r})()"%(m,m)
import math
def same(a,b,tol=40):
    if a is None or b is None: return (0,0,0,'none')
    k=[i for i in a if i in b]; good=[i for i in k if math.hypot(a[i][0]-b[i][0],a[i][1]-b[i][1])<tol]; return (len(good),len(a),len(b),[(i,a[i],b[i]) for i in k if i not in good][:4])
async def cmp(A,B,m,what):
    for _ in range(12):
        a,b=await asyncio.gather(A.E(ENT(m)),B.E(ENT(m))); c,d=await asyncio.gather(A.E(CARS(m)),B.E(CARS(m))); r,q=same(a,b),same(c,d,70)
        good=r[1]>0 and r[0]>=max(r[1],r[2])-1 and q[0]>=max(q[1],q[2])-2
        if good: break
        await asyncio.sleep(.5)
    ok(what+' ('+m+')',good,(r,q)); return good
async def put(w,x,y,d='right'): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.z=p.zFrom=0;p.dir='{d}';p.moving=false;p.sitK=0;game.calmT=game.clock+9999}})()")
async def walk(w,o,key,to,t=9):
    """hold a key until the map is `to`; what the other one sees meanwhile"""
    S=[]; await w.E("window.FD=0;window.MO=0;window.FI=setInterval(()=>{FD=Math.max(FD,game.fade);},16);0"); await w.E(f"__input.down('{key}');0")
    done=None
    for i in range(int(t/.08)):
        S.append(await asyncio.gather(w.E(CP),o.E(OP),w.E("game.coop.mapId()")))
        if S[-1][2]==to:
            done=done or i
            if i>done+12: break
        await asyncio.sleep(.08)
    await w.E(f"__input.up('{key}');clearInterval(FI);0"); fd=await w.E("FD"); hid=sum(1 for q in S if not q[1][2] or q[1][3]); jump=max([math.hypot(S[i+1][1][0]-S[i][1][0],S[i+1][1][1]-S[i][1][1]) for i in range(len(S)-1)]+[0]); gap=max(math.hypot(q[0][0]-q[1][0],q[0][1]-q[1][1]) for q in S)
    return done is not None,fd,hid,round(jump),round(gap),S[-1]
async def f(b):
    A,B=await two(b); G=[A,B]
    for w in G: await w.E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','metMe','obj'])game.set(k);game.runScript=game.runScript;0")
    await warp_all('xaravgi',48,7,'right'); await asyncio.sleep(2); await clear(G)
    print('     ',await A.E(PIC),await B.E(PIC)); ok('B sees the host\'s street and the ones around it',await B.E("game.world.net.pic&&__near.near(game).length>0&&__near.near(game).every(n=>n.w.net.pic)"))
    N=json.loads(await B.E("JSON.stringify(__near.near(game).map(n=>n.id))"))
    for m in ['xaravgi',*N[:3]]: await cmp(A,B,m,'same people and cars')
    await put(A,45,8); await put(B,49,8); await asyncio.sleep(.6); r=await walk(B,A,'right','stadium'); await clear(G); ok('B walks over: no black, never gone, no jump',r[0] and r[1]==0 and r[2]==0 and r[3]<40,r); print('     ',await A.E(PIC),await B.E(PIC)); ok('still the host\'s people',await B.E("game.world.net.pic"))
    await cmp(A,B,'stadium','same people after B went over'); await cmp(A,B,'xaravgi','and behind him')
    r=await walk(A,B,'right','stadium'); await clear(G); ok('the host follows',r[0] and r[1]==0 and r[2]==0 and r[3]<40,r); await cmp(A,B,'stadium','same people, the host is over'); await cmp(A,B,'xaravgi','and the old street')
    # a car, driven over by B while A looks
    r=await walk(A,B,'left','xaravgi'); await clear(G); r=await walk(B,A,'left','xaravgi'); await clear(G); await put(A,46,11); await put(B,40,8)
    await A.E("(()=>{const v=__near.newVehicle({kind:'car',x:42*16,y:7.8*16,ang:0,color:'#d02020'});game.world.vehicles.push(v);window.VID=v.id})()"); await asyncio.sleep(1); vid=await A.E("VID")
    await B.E(f"(()=>{{const v=game.world.vehicles.find(v=>v.id==={vid});game.enterVehicle?game.enterVehicle(v):0}})()"); await asyncio.sleep(1); ok('B is in the car',await B.E("!!game.drive"),await A.E(f"(game.world.vehicles.find(v=>v.id==={vid})||{{}}).by===[...game.coop.others.keys()][0]"))
    if 'nocar' not in sys.argv:
        ALL="(()=>{const L=[game.world,...__near.near(game).map(n=>n.w)];return L.flatMap((w,i)=>w.vehicles.filter(v=>v.color==='#d02020').map(v=>(i?__near.near(game)[i-1].id:game.coop.mapId())+' '+v.id+' '+Math.round(v.x)+','+Math.round(v.y)+' '+(v.by||v.who?1:0)))})()"
        S=[]; await B.E("window.FD=0;window.FI=setInterval(()=>{FD=Math.max(FD,game.fade)},16);__input.down('right');0")
        for i in range(70):
            S.append(await asyncio.gather(A.E(ALL),B.E("game.coop.mapId()"))); await asyncio.sleep(.05)
            if S[-1][1]=='stadium' and i>8 and S[-8][1]=='stadium': break
        await B.E("__input.up('right');clearInterval(FI);0"); n=[len(q[0]) for q in S]; ok('B drives over: one car all the time, no black',max(n)==1 and min(n)==1 and S[-1][1]=='stadium' and await B.E("FD")==0,(n.count(0),n.count(2),S[-1],await B.E("game.drive&&game.drive.id"))); await asyncio.sleep(1.5); await clear(G)
        print('     ',await A.E(ALL),await B.E(ALL))
        # A gets in with B and they drive back
        await B.E("game.drive.speed=0;0"); r=await A.E("(()=>{const n=__near.near(game).find(n=>n.id==='stadium');const v=n.w.vehicles.find(v=>v.color==='#d02020');return [Math.round(v.x/16)+n.dx,Math.round(v.y/16)+n.dy]})()"); print('      car seen by A at',r)
        await A.E(f"game.ride([...game.coop.others.keys()][0]);0"); await asyncio.sleep(.8); ok('A sits next to him: his map goes along',await A.E("game.coop.mapId()==='stadium'&&!!game.riding&&game.fade===0"),await A.E("[game.coop.mapId(),game.riding]")); await clear(G)
        await B.E("game.drive.ang=Math.PI;window.FD=0;__input.down('left');0"); await A.E("window.FD=0;window.FI=setInterval(()=>{FD=Math.max(FD,game.fade)},16);0"); t=await B.until("game.coop.mapId()==='xaravgi'",6); await asyncio.sleep(.6); await B.E("__input.up('left');0"); await asyncio.sleep(1); ok('back over with a passenger',await A.E("game.coop.mapId()==='xaravgi'&&!!game.riding&&FD===0"),(t,await A.E("[game.coop.mapId(),game.riding,FD,Math.round(game.player.px),Math.round(game.player.py)]"),await B.E("[Math.round(game.drive.x),Math.round(game.drive.y)]"))); await clear(G)
        await B.E("game.drive.speed=0;0"); await asyncio.sleep(.8); await A.E("clearInterval(FI);game.getOut(game.coop.carOf(game.riding));0"); await B.E("game.exitVehicle();0"); await asyncio.sleep(1); ok('both out',await A.E("!game.riding&&!game.player.hidden") and await B.E("!game.drive"))
    # the police, next door to the host
    await put(A,49,8); await asyncio.sleep(.3); await put(B,49,9); await walk(B,A,'right','stadium'); await clear(G); await B.E("game.addWanted(2.4);0"); await asyncio.sleep(4); r=await A.E("[game.law.on,...__near.near(game).map(n=>n.id+':'+n.w.ents.filter(e=>e.id.startsWith('cop')).length),game.world.ents.filter(e=>e.id.startsWith('cop')).length]"); q=await B.E("game.world.ents.filter(e=>e.id.startsWith('cop')&&!e.hidden).length"); ok('the police look for B where B is',r[0]=='stadium' or r[-1]>0,(r,q,await B.E("game.wanted")))
    await A.E("game.save.wanted=0;0"); await asyncio.sleep(2.5); ok('and go home',await A.E("[game.world,...__near.near(game).map(n=>n.w)].every(w=>!w.ents.some(e=>e.id.startsWith('cop')))")); await clear(G)
    # the host goes far away: B runs the street from now on, the people stay where they are
    b0=await B.E(ENT('stadium')); await A.E("game.runScript(()=>game.warp('forest',20,20,'down'));0"); await A.until("game.coop.mapId()==='forest'&&game.fade===0",12); t=await B.until("!game.world.net.pic",6); b1=await B.E(ENT('stadium')); r=same(b0,b1,60); ok('B runs it now, nobody jumped',t is not None and r[0]>=r[1]-2 and await B.E("game.fade===0"),(t,r)); print('     ',await A.E(PIC),await B.E(PIC)); await clear(G)
    await asyncio.sleep(3); b2=await B.E(ENT('stadium')); r=same(b1,b2,3); ok('and they walk about',r[0]<r[1],r)
    # and comes back: it's handed to him the way it is
    b0,c0=await B.E(ENT('stadium')),await B.E(CARS('stadium')); await A.E("game.runScript(()=>game.warp('xaravgi',50,8,'right'));0"); await A.until("game.coop.mapId()==='xaravgi'&&game.fade===0",12); t=await B.until("game.world.net.pic",8); await asyncio.sleep(.4); b1=await B.E(ENT('stadium')); r=same(b0,b1,90); ok('handed over, nobody jumped',t is not None and r[0]>=r[1]*.7,(t,r)); await clear(G); await cmp(A,B,'stadium','same people again'); await cmp(A,B,'xaravgi','in both')
if __name__=='__main__': go(f)
