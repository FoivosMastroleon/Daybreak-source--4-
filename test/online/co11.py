from co10 import meet2,PUT,TO,BR,FIGHT
from net_h import *
import co10
CAR="(()=>{const v=game.wheels;return v?[v.id,Math.round(v.x),Math.round(v.y),+v.ang.toFixed(2),Math.round(v.speed)]:null})()"
async def answer(w,n=12):
    for _ in range(n):
        await w.E("if(game.ui.choice)game.ui.choice.idx=0;if(game.ui.say||game.ui.choice)__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')"); await asyncio.sleep(.12)
        if not await w.E("game.busy"): break
async def near(w,v): return await w.E(f"(()=>{{const v=game.world.vehicles.find(q=>q.id==={v});for(let r=1;r<4;r++)for(let y=-r;y<=r;y++)for(let x=-r;x<=r;x++){{const X=Math.floor(v.x/16)+x,Y=Math.floor(v.y/16)+y;if(game.world.blocked(X,Y,game.player))continue;const dx=v.x-X*16-8,dy=v.y-Y*16-8,d=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');({PUT})(X,Y,d);const a=game.findAct();if(a&&/Get in|Ride/.test(a.verb))return a.verb}}return 'no'}})()")
async def f(b):
    QUICK=len(sys.argv)>1 and sys.argv[1]=='quick'
    H,G=await meet2(b); await warp_all('xaravgi',22,24,'down'); await G.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0",15); await asyncio.sleep(2); await G.E("game.set('driveTut');game.set('driveTut2');0"); await H.E("game.set('driveTut');game.set('driveTut2');0")
    if not QUICK:
        vid=await G.E("(()=>{const p=game.player;const L=game.world.vehicles.filter(v=>v.kind==='car'&&!v.tag&&!v.far&&!v.police).sort((a,b)=>Math.hypot(a.x-p.px,a.y-p.py)-Math.hypot(b.x-p.px,b.y-p.py));return L[0]&&L[0].id})()"); print('car',vid,await near(G,vid)); await G.E("game.interact();0"); await G.until("!!game.ui.choice",4); await answer(G); t=await G.until("!!game.drive",5); ok('a friend steals a car',t is not None,await G.E(CAR)); await asyncio.sleep(.6)
        ok('the host knows who drives',await H.E(f"!!game.world.vehicles.find(v=>v.id==={vid}&&v.by)"))
        # the host gets in
        v=await near(H,vid); await H.E("game.interact();0"); await asyncio.sleep(.3); ok('the host rides along',await H.E("!!game.riding"),v)
        a0=await H.E(CAR)
        # drive around: try directions until it moves well
        far=0
        for d in ('up','down','left','right','up','left'):
            await G.E(f"__input.down('{d}')"); await asyncio.sleep(1.3); await G.E(f"__input.up('{d}')"); a=await G.E(CAR); h=await H.E(CAR); far=max(far,abs(a[1]-a0[1])+abs(a[2]-a0[2]))
        await G.E("__input.down('b')"); await asyncio.sleep(1.2); await G.E("__input.up('b')"); await asyncio.sleep(.5); a=await G.E(CAR); h=await H.E(CAR); ok('the car is in the same place on both screens',far>40 and abs(a[1]-h[1])<3 and abs(a[2]-h[2])<3 and abs(a[3]-h[3])<.1,[far,a,h]); ok('the passenger is in it',await H.E("Math.hypot(game.player.px+8-game.wheels.x,game.player.py+8-game.wheels.y)<2")); await H.shot('p5_ride',6); await asyncio.sleep(.4); await G.shot('p5_drive',6)
        # leave the area by car
        w=json.loads(await G.E("(()=>{const w=game.world.def.warps.filter(w=>!w.cond&&game.maps[w.to]&&!game.maps[w.to].indoor);const e=w.filter(q=>q.x===0||q.y===0||q.x===game.world.w-1||q.y===game.world.h-1);return JSON.stringify(e[Math.floor(e.length/2)])})()"))
        await G.E(f"(()=>{{const v=game.drive,w={json.dumps(w)},A={{right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}}[w.dir];for(let k=20;k<120;k+=6){{const x=w.x*16+8-Math.cos(A)*k,y=w.y*16+8-Math.sin(A)*k;if(!game.vehHits(v,x,y,A)){{v.x=x;v.y=y;v.ang=A;v.speed=0;break}}}}}})()"); await asyncio.sleep(.5); await G.E(f"__input.down('{w['dir']}')"); await G.until(f"game.coop.mapId()==='{w['to']}'",12); await G.E(f"__input.up('{w['dir']}')"); t=[await q.until(f"game.coop.mapId()==='{w['to']}'&&game.fade===0&&!!game.wheels&&game.wheels.id>0",8) for q in(G,H)]; await asyncio.sleep(1); a=await G.E(CAR); h=await H.E(CAR)
        if not h or not a: print('LOST',w,[await z.E("JSON.stringify([game.coop.mapId(),game.busy,game.fade,game.scene,!!game.drive,!!game.riding,game.player.x,game.player.y,game.drive&&[game.drive.x,game.drive.y,game.drive.speed],game.coop.leaving,game.ui.say&&game.ui.say.text,game.ui.toasts.map(q=>q.text||q.msg)])") for z in(G,H)])
        ok('they drive to the next area together',None not in t and a and h and abs(a[1]-h[1])<9 and abs(a[2]-h[2])<9,[w['to'],a,h,await H.E("[game.riding,game.player.hidden].join()")]); print('vehicles',await G.E("game.world.vehicles.length"),await H.E("game.world.vehicles.length"),await H.E("game.world.vehicles.filter(v=>v.by).length"))
        # out, both
        await H.E("__input.down('a')"); await asyncio.sleep(.1); await H.E("__input.up('a')"); await asyncio.sleep(.3); await G.E("__input.down('a')"); await asyncio.sleep(.1); await G.E("__input.up('a')"); await asyncio.sleep(1.5); q=[await z.E("[!!game.drive,!!game.riding,game.player.hidden,[...game.coop.others.values()][0].b.hidden].join()") for z in(G,H)]; ok('both get out',q==['false,false,false,false']*2,q); c=[await z.E("JSON.stringify(game.world.vehicles.map(v=>[v.id,Math.round(v.x),Math.round(v.y)]).sort((a,b)=>a[0]-b[0]))") for z in(G,H)]; A,Bq=map(json.loads,c); ok('the parked cars agree',len(A)==len(Bq) and all(x[0]==y[0] and abs(x[1]-y[1])+abs(x[2]-y[2])<4 for x,y in zip(A,Bq) if True) or sum(1 for x in A if any(x[0]==y[0] and abs(x[1]-y[1])+abs(x[2]-y[2])<30 for y in Bq))>=len(A)-2,[len(A),len(Bq)])
    if len(sys.argv)>1 and sys.argv[1]=='trip': return
    # take a car out of the traffic
    await warp_all('avenue',30,14,'down'); await G.until("game.coop.mapId()==='avenue'&&!game.busy&&game.fade===0",15); await asyncio.sleep(1.5); await answer(H,20); await answer(G,20); await G.until("!game.coop.alone",10); await asyncio.sleep(2.5); await G.until("!game.busy",10)
    await H.E("window.R0=Math.random;Math.random=()=>.99;setTimeout(()=>Math.random=R0,2500);0")   # a driver who would rather run
    r=await G.E("""(()=>{const c=game.world.activeCars().filter(c=>!c.police).map(c=>c);for(const k of c){for(let r=1;r<4;r++)for(const [x,y] of [[0,-r],[0,r],[r,0],[-r,0]]){const X=Math.floor((k.x+k.w/2)/16)+x,Y=Math.floor((k.y+k.h/2)/16)+y;if(game.world.blocked(X,Y,game.player))continue;const p=game.player;p.x=p.fx=X;p.y=p.fy=Y;p.px=X*16;p.py=Y*16;p.moving=false;const D=x>0?'left':x<0?'right':y>0?'up':'down';p.dir=D;p.faceA=undefined;const a=game.findAct();if(a&&a.verb==='Steal'){window.JC=k.id;a.run();return 'took '+k.id}}}return 'none in reach of '+c.length})()""")
    await G.E('game.save.party[0].level=12;game.save.party[0].hp=150;0')
    for i in range(14): print('  ',await G.E("[game.scene,game.busy,game.ui.say&&(game.ui.say.pages||[]).join(' ').slice(0,70),!!game.drive,game.world.vehicles.map(v=>v.id+(v.mine?'m':'')).join('/')].join(' | ')")); await answer(G,2)
    if await G.E("!!game.brawl"): await G.E(FIGHT); await G.until("!game.brawl",40); await G.E("clearInterval(FT);for(const k of ['up','down','left','right','a'])__input.up(k);0"); await answer(G,20)
    t=await G.until("!!game.drive",5); await asyncio.sleep(1); jc=await G.E("window.JC"); ok('a friend takes a car out of the traffic',t is not None and await H.E("game.world.vehicles.filter(v=>v.by).length===1") and not await H.E(f"game.world.cars.some(c=>c.id==={jc})"),[r,await G.E(CAR),await G.E(TO)])
    # police after the friend (the host is left alone: this is about the friend)
    await H.E('game.calmT=game.clock+9999;0')
    await G.E("game.addWanted(3);0"); await asyncio.sleep(1); ok('his stars are everybody\'s',await H.E("game.wanted>=2.1"),[await H.E("game.wanted"),await G.E("game.wanted")]); t=await H.until("game.world.ents.some(e=>e.id.startsWith('cop'))",15); t2=await H.until("game.world.vehicles.some(v=>v.pursuit)",15); await asyncio.sleep(1.5); print('prey is the guest',await H.E("game.coop.preyId!==game.coop.s.me"),'cops',await H.E("game.world.ents.filter(e=>e.id.startsWith('cop')).length"),await G.E("game.world.ents.filter(e=>e.id.startsWith('cop')&&!e.hidden).length"),'patrols',await H.E("game.world.vehicles.filter(v=>v.pursuit).length"),await G.E("game.world.vehicles.filter(v=>v.pursuit).length")); ok('police on foot and in cars, on both screens',t is not None and t2 is not None and await G.E("game.world.vehicles.some(v=>v.pursuit)"),[t,t2]); await G.shot('p5_police',6)
    # he gets out: a cop comes for him
    await G.E("game.drive&&(game.drive.speed=0,game.exitVehicle());0"); await H.E(f"({PUT})(4,14,'down');0"); await G.E("game.save.party[0].level=12;game.save.party[0].hp=150;game.addWanted(2);0"); t=await G.until("!!game.ui.say&&/POLICE|Police/.test(game.ui.say.who||'')||!!game.brawl",45); ok('the police catch the friend, at his PC',t is not None,[t,await G.E("game.ui.say&&[game.ui.say.who,(game.ui.say.pages||[game.ui.say.text])[0]].join(': ')")]); await answer(G,10); t=await G.until("!!game.brawl",8); print('police fight',t,await G.E(BR)); await G.E(FIGHT)
    if t is not None: t=await G.until("!game.brawl",60); await asyncio.sleep(1); await answer(G,15); print('after',await G.E("game.scene+' '+game.busy+' '+game.wanted.toFixed(1)+' '+game.save.party[0].hp"),await H.E("game.world.ents.filter(e=>e.id.startsWith('cop')).length"))
if __name__=='__main__': go(f)
