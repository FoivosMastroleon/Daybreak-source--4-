# online: cars, drivers, the police and the new clothes, for the host and for his friend
from co21 import two
from net_h import *
PUT="""(()=>{const c=game.world.activeCars().find(c=>!c.turn&&(c.dir==='left'||c.dir==='right')&&c.x>120&&c.x<game.world.w*16-160&&!c.police%s);if(!c)return null;const p=game.player;%s;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.faceA=undefined;p.moving=false;return c.id})()"""
FRONT="const s=c.dir==='right'?1:-1;p.px=(s>0?c.x+c.w+12:c.x-12)-8;p.py=c.y+c.h/2-8.5;game.hitCdT=-9"
SIDE="for(const dy of [18,-18]){const x=c.x+c.w/2,y=c.y+c.h/2+dy;if(!__walk.inside(game,x,y)){p.px=x-8;p.py=y-8.5;p.dir=dy>0?'up':'down';break}}"
async def clear(w):
    await PAGES[0].E("game.world.traffic.newT=0;0")   # (enough cars for all of this)
    for _ in range(14):
        if not await w.E("game.busy||game.scene!=='world'"): return
        await w.E("game.brawl&&game.rescue();game.ui.say&&!game.ui.choice&&(__input.down('a'),setTimeout(()=>__input.up('a'),60));0"); await asyncio.sleep(.4)
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("game.set('seenAvenue');game.set('driveTut');game.set('driveTut2');0")
    await warp_all('avenue',30,8); await asyncio.sleep(3)
    await A.E('setInterval(()=>{game.world.traffic.newT=0},700);0')   # enough cars for all of this
    ok('together',not await B.E("game.coop.alone"))
    for w,o,n in ((A,B,'host'),(B,A,'friend')):
        # hit by a car
        got=False
        for _ in range(8):
            await clear(w); h=await w.E("game.save.party[0].hp"); 
            if await w.E(PUT%("&&(c.v||0)>30",FRONT)) is None: await asyncio.sleep(.8); continue
            if await w.until("game.player.downT>0",1.2) is not None: got=True; break
        ok(n+': the car knocks him down',got); seen=await o.until("[...game.coop.others.values()][0].b.downT>0",1.5); ok(n+': his friend sees him lying there',seen is not None)
        ok(n+': he gets up',await w.until("!(game.player.downT>0)&&!(game.player.crumple>0)",4) is not None); ok(n+': it hurt',await w.E("game.save.party[0].hp")<h,h)
        # a car taken: the driver gets out, on both screens, and fights
        await A.E("window.R0=window.R0||Math.random;Math.random=()=>.99;0"); id=None
        for _ in range(8):
            await clear(w); id=await w.E(PUT%('',SIDE)); 
            if id is not None: await w.E("game.interact();0"); 
            if id is not None and await w.until("!!game.drive||game.ui.choice",3) is not None and await w.E("!!game.drive"): break
            await w.E("game.ui.choice&&(__input.down('b'),setTimeout(()=>__input.up('b'),60));0"); await asyncio.sleep(1)
        ok(n+': he took a car',await w.E("!!game.drive"),id); id=-1 if id is None else id
        d=await A.until("game.world.ents.some(e=>e.id.startsWith('drv'))",3),await B.until("game.world.ents.some(e=>e.id.startsWith('drv')&&!e.hidden)",4); ok(n+': the driver is out, on both screens',None not in d,d)
        ok(n+': the car is gone from the traffic on both',await A.E(f"!game.world.cars.some(c=>c.id==={id})") and await B.until(f"!game.world.cars.some(c=>c.id==={id})",3) is not None)
        await A.E("Math.random=R0;0"); await clear(w); await w.E("game.drive&&game.exitVehicle();0"); await asyncio.sleep(1)
        # another driver, a brave one: no car, a fight
        await A.E("Math.random=()=>.01;0"); fight=False
        for _ in range(8):
            await clear(w); id=await w.E(PUT%('',SIDE))
            print('  try',id,await w.E('game.findAct()&&game.findAct().verb'),await w.E('JSON.stringify([game.busy,game.scene,game.world.activeCars().map(c=>[c.id,c.dir,Math.round(c.x),c.police?1:0])])'))
            if id is None: await asyncio.sleep(1.5); continue
            await w.E("game.interact();0")
            if await w.until("game.scene==='brawl'",3) is not None: fight=True; break
            await w.E("game.ui.choice&&(__input.down('b'),setTimeout(()=>__input.up('b'),60));game.drive&&game.exitVehicle();0"); await asyncio.sleep(.8)
        ok(n+': a brave driver fights him for the car',fight and not await w.E("!!game.drive")); await A.E("Math.random=R0;0"); await clear(w); await asyncio.sleep(1)
        # hitting a car with somebody in it, twice
        await A.E("Math.random=()=>.6;0"); await w.E("game.save.party[0].hp=200;0"); k=await A.E("game.world.cars.length"); fight=False
        for _ in range(8):
            await clear(w); c=await w.E(PUT%('&&(c.v||0)<60',SIDE)); 
            print('  hit',c)
            if c is None: await asyncio.sleep(1.5); continue
            await A.E(f"(()=>{{const c=game.world.cars.find(c=>c.id==={c});if(c){{c.v=0;c.stun=4}}}})()")
            for _ in range(5): await w.E("__input.down('x');setTimeout(()=>__input.up('x'),60);0"); await asyncio.sleep(.6)
            if await w.until("game.scene==='brawl'",2.5) is not None: fight=True; break
        ok(n+': he hit a car twice, the driver gets out and fights him',fight,await A.E("[game.world.cars.length,game.world.cars.map(c=>c.dents||0).join()]")); await A.E("Math.random=R0;0"); await clear(w); await asyncio.sleep(1)
        # wanted: the same stars and the same circle for both; a fine clears it for both
        await A.E("game.save.wanted=0;0"); await asyncio.sleep(.6); await w.E("game.addWanted(3);game.save.money=9000;game.calmT=0;0"); await asyncio.sleep(1.2)
        s=[await q.E("JSON.stringify([+game.wanted.toFixed(1),!!game.law.last])") for q in (A,B)]; ok(n+': both are wanted and see the circle',all(json.loads(q)[0]>1 and json.loads(q)[1] for q in s),s)
        t=None
        for i in range(45):   # (somebody who doesn't move for six seconds is left alone)
            await w.E(f"__input.down('{['left','right'][i%2]}');setTimeout(()=>__input.up('{['left','right'][i%2]}'),120);0"); t=await w.until("game.ui.choice&&game.ui.choice.opts.some(o=>/PAY/.test(o))",.9)
            if t is not None: t=i; break
        ok(n+': a cop offers a fine',t is not None,t if t is not None else [await A.E("JSON.stringify([game.wanted,game.law.evading,game.law.seenT,game.law.last,game.world.ents.filter(e=>e.id.startsWith('cop')).map(e=>[e.id,e.x,e.y,e.busy,e.moving])])"),await w.E("JSON.stringify([game.player.x,game.player.y,game.busy,game.scene,game.calmT,game.clock,game.player.hidden,!!game.drive,game.ui.say&&game.ui.say.text])")])
        if t is not None:
            if n=='friend': await w.shot('co23_fine')
            await w.E("game.ui.choice.idx=0;__input.down('a');setTimeout(()=>__input.up('a'),60);0"); await asyncio.sleep(1.5); await clear(w)
            ok(n+': paid, and both are free',await A.until("game.wanted<1",4) is not None and await B.until("game.wanted<1",4) is not None,[await A.E("game.wanted"),await B.E("game.wanted"),await w.E("game.save.money")])
        await A.E("game.save.wanted=0;0"); await clear(w)
        await w.E('game.calmT=game.clock+9999;0')
        # a skin
        await w.E("game.save.party[0].gear.skin='sk_king';0"); await asyncio.sleep(1.2); ok(n+': his friend sees the new skin',await o.E("[...game.coop.others.values()][0].b.look.skinId")=='sk_king')
go(f)
