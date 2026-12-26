# the driving missions, played for real by the guest with the host as passenger or bystander. python3 co19.py [guest|host]
from co11 import meet2,answer,CAR,near
from net_h import *
WHO=sys.argv[1] if len(sys.argv)>1 else 'guest'
async def f(b):
    H,G=await meet2(b); D,O=(G,H) if WHO=='guest' else (H,G); print('driver',D.n,WHO)
    for w in(H,G): await w.E("game.calmT=game.clock+9999;for(const k of ['driveTut','driveTut2','seenAvenue','ch1Done','ch2Start','o1Start','o1Done'])game.set(k);0")
    async def flags(*k): await H.E("for(const k of "+json.dumps(k)+")game.set(k);0"); await asyncio.sleep(1.5)
    async def off(*k): await H.E("for(const k of "+json.dumps(k)+")game.set(k,false);0"); await asyncio.sleep(1.2)
    async def to(m,x,y):
        for _ in range(3):
            await asyncio.gather(*[w.E(SKIP) for w in(H,G)]); await asyncio.sleep(.8)
        await H.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'down'),'story');0"); t=[await w.until(f"game.coop.mapId()==='{m}'&&!game.busy&&game.fade===0",15) for w in(H,G)]; ok('at '+m,None not in t,t); await asyncio.sleep(1.5)
    async def both(k,t=25):
        for _ in range(int(t/1.2)):
            for w in(D,O): await w.E("game.cine&&(game.cine.skip=true);0"); await answer(w,2)
            if await D.E(f"!!game.flag('{k}')&&!game.busy") and await O.E(f"!!game.flag('{k}')"): return True
        return [await w.E("JSON.stringify([game.busy,game.ui.say&&game.ui.say.text.slice(0,80),!!game.coop.lock,game.coop.talking,!!game.drive,game.scene,!!game.cine,game.coop.host,game.coop.stopped,game.fade])") for w in(D,O)]
    async def get(sel):
        v=await D.E(f"(()=>{{const v=game.world.vehicles.find(v=>{sel});return v&&v.id}})()"); 
        if v is None: ok('the vehicle is there',False,sel); return None
        await near(D,v); await D.E("game.interact();0"); await D.until("!!game.drive||!!game.ui.choice||!!game.ui.say",5); await answer(D,14); ok('in it',await D.E("!!game.drive"),await D.E("game.drive&&(game.drive.tag||game.drive.kind)")); return v
    async def ride(): 
        v=await D.E("game.drive.id"); await near(O,v); await O.E("game.interact();0"); await asyncio.sleep(.6); ok('the other one rides along',await O.E("!!game.riding"))
    async def put(x,y,s=0): await D.E(f"(()=>{{const v=game.drive;v.x={x};v.y={y};v.speed={s};game.player.px=v.x-8;game.player.py=v.y-8}})()")
    T=16; X=lambda m,x,y: f"game.__RM?[0]:0"
    # 1 park a getaway car
    await flags('ch2Wheels','hasGun'); await to('kormazSt',6,8); await H.E("0"); r=await get("!v.ai&&!v.by&&!v.police"); 
    if r is not None:
        g=await D.E("(()=>{const t=__TG&&__TG(game);return t&&[t.map,t.x,t.y]})()") if await D.E("typeof __TG!=='undefined'") else None
        sp=await D.E("JSON.stringify(game.guideTile())"); print('pin',sp); s=json.loads(sp); await put(s['x']*16+8,s['y']*16+8); await asyncio.sleep(.3); await D.E("game.exitVehicle();0"); ok('1 the getaway car is parked',(await both('ch2WheelsDone'))is True,await H.E("game.flag('obj')"))
    # 2 mom's Fiat
    await flags('gunDone','ch2Done','ch3Start','ch3Done','momCar','momCarFree'); await to('avenue',24,16); 
    if await get("v.tag==='momcar'") is not None:
        await ride(); await D.E("game.coop.leave('petarSt',3,9,'right').then(r=>window.LV=r);0"); t=[await w.until("game.coop.mapId()==='petarSt'&&game.fade===0",15) for w in(D,O)]; r=await both('momCarDone',45); ok('2 mom has her Fiat back',r is True,[t,r])
    # 3 Beans' cousin's car
    await flags('ch4Start','binoCar'); await to('panorama',6,10)
    if await get("v.tag==='binocar'") is not None:
        await ride(); await D.E("game.coop.leave('avenue',20,14,'right');0"); t=[await w.until("game.coop.mapId()==='avenue'&&game.fade===0",15) for w in(D,O)]; await asyncio.sleep(1); s=json.loads(await D.E("JSON.stringify(game.guideTile())")); print('pin',s); await put(s['x']*16+8,s['y']*16+8); r=await both('binoCarDone'); ok('3 the green car is delivered',r is True,[t,r])
    # 4 tailing Nitro
    await flags('ch4Done','ch5Start','ch5Active','ch5Tail','forestDone'); await to('xaravgi',22,24); await D.E("game.runScript(()=>game.warp('avenue',6,14,'right'),'story');0"); t=[await w.until("game.coop.mapId()==='avenue'&&game.fade===0&&!game.busy",15) for w in(H,G)]; await asyncio.sleep(1.5); w8=[await w.E("game.watch&&game.watch.label") for w in(D,O)]; print('who has it',w8); W=D if w8[0] else O; ok('4 one of them has the mission, both see Nitro',bool(w8[0]) != bool(w8[1]) and all([await w.E("game.world.vehicles.filter(v=>v.tag==='nio').length===1") for w in(D,O)]),w8)
    await W.E("window.FO=setInterval(()=>{const n=game.world.vehicles.find(v=>v.tag==='nio');if(n&&game.watch){const p=game.player;p.px=n.x-8-90*Math.cos(n.ang);p.py=n.y-8-90*Math.sin(n.ang);p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.moving=false}},60);0"); t=await W.until("!game.watch||!!game.ui.say",60); await W.E("clearInterval(FO);0"); D,O=(W,H if W is G else G); r=await both('ch5Tailed',40); ok('  and tails him to the van',r is True,[t,r])
    # 5 the courier
    await flags('ch5Done','ch6Start','ch6Proof','ch6Card'); await off('ch5Active','ch5Tail'); await to('xaravgi',22,24); await D.E("game.runScript(()=>game.warp('avenue',18,14,'right'),'story');0"); [await w.until("game.coop.mapId()==='avenue'&&game.fade===0&&!game.busy",15) for w in(H,G)]; await asyncio.sleep(1.5); w8=[await w.E("game.watch&&game.watch.label") for w in(D,O)]; print('who has it',w8); W=D if w8[0] else O; D,O=(W,H if W is G else G)
    for d in(50,14):
        await W.E(f"window.FO&&clearInterval(FO);window.FO=setInterval(()=>{{const n=game.world.vehicles.find(v=>v.tag==='courier');if(n&&game.watch){{const p=game.player;p.px=n.x-8-{d};p.py=n.y-8;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.moving=false}}}},60);0"); await asyncio.sleep(2.5)
    await W.E("clearInterval(FO);0"); r=await both('ch6CardGot',40); ok('5 the courier is caught',r is True,r)
    # 6 through the shutter
    await flags('ch6Heist','ch6Done','hasDrive','beatMorello','ch7Start','ch7Ram'); await to('xaravgi',26,18)
    if await get("v.kind==='car'&&!v.ai&&!v.by&&!v.tag&&!v.police") is not None:
        s=json.loads(await D.E("JSON.stringify((w=>({x:w.x,y:w.y}))(game.world.def.warps.find(w=>w.to==='restaurant')))")); print('door',s); await put(s['x']*16+8,s['y']*16+70,110); await D.E("(()=>{const v=game.drive;v.ang=-Math.PI/2;let n=0;const k=setInterval(()=>{if(!game.drive||++n>30)return clearInterval(k);game.drive.speed=110;game.drive.impact=110},30)})()"); r=await both('ch7Rammed',30); ok('6 through the shutter',r is True,[r,await O.E("game.world.vehicles.length"),await D.E("game.world.vehicles.length")])
    await asyncio.sleep(1.5); q=[await w.E("JSON.stringify(Object.keys(game.coop.s.camp.shared.flags).filter(k=>game.coop.s.camp.shared.flags[k]).sort())") for w in(H,G)]; ok('the same story on both PCs',q[0]==q[1],sorted(set(json.loads(q[0]))^set(json.loads(q[1]))))
if __name__=='__main__': go(f)
