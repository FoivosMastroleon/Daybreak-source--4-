# online 7.9: two on one bench, clothes on a bike, the tape and the lunchbox, talk gestures and props, ladders, the new menus
from co21 import two
from net_h import *
OTH="[...game.coop.others.values()][0].b"
async def f(b):
    A,B=await two(b)
    await warp_all('xaravgi',20,20); await asyncio.sleep(3)
    # one bench, two people
    for w in (A,B): await w.E("game.save.time=12*60;0")
    be=json.loads(await A.E("JSON.stringify(game.world.def.objs.filter(o=>o.t==='bench'&&game.world.ents.every(e=>e.hidden||Math.hypot(e.x-o.x,e.y-o.y)>3))[0])")); P2=(be['x'],be['y'])
    for w,dx in ((A,0),(B,1)): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={be['x']+dx};p.y=p.fy={be['y']+1};p.px=p.x*16;p.py=p.y*16;p.dir='up';p.faceA=undefined}})()")
    await asyncio.sleep(1)
    for w in (A,B): await w.E("(()=>{const o=game.world.def.objs.find(o=>o.t==='bench'&&o.x===%d&&o.y===%d);game.lastObj=o;void __SCRIPTS.obj_bench(game)})()"%P2)
    await asyncio.sleep(1)
    for i in range(8):
        for w in (A,B): 
            if await w.E('!!game.ui.choice'): await w.pg.keyboard.press('KeyZ')
        await asyncio.sleep(.5)
    print([await w.E("[game.busy,game.ui.choice&&game.ui.choice.opts,window.__seat&&__seat.st].join('|')") for w in (A,B)])
    s=[json.loads(await w.E("JSON.stringify([game.player.sitK||0,game.player.px,game.player.py])")) for w in (A,B)]; ok('both sit',s[0][0]>.9 and s[1][0]>.9,s)
    ok('next to each other, not on top',abs(s[0][1]-s[1][1])>=10,[s[0][1],s[1][1]])
    o=[json.loads(await w.E(f"JSON.stringify([{OTH}.sitK||0,{OTH}.px])")) for w in (A,B)]; ok('each sees the friend on his own half',abs(o[0][1]-s[1][1])<4 and abs(o[1][1]-s[0][1])<4,o)
    for w in (A,B): await w.pg.keyboard.down('ArrowDown'); await asyncio.sleep(.6); await w.pg.keyboard.up('ArrowDown')
    await asyncio.sleep(1.5)
    # bike in a raincoat
    await A.E("const f=game.save.party[0];f.gear=f.gear||{};f.gear.outfit='raincoat';0"); await asyncio.sleep(1.5)
    r=await A.E("(()=>{const v=game.world.vehicles.find(q=>q.kind!=='car'&&!q.ai&&!q.by);if(!v)return 'none';game.enterVehicle(v);return v.id+' '+(v.rider===game.player.look||v.rider===game.playerLook())})()"); await asyncio.sleep(2)
    j=await B.E("(()=>{const o=[...game.coop.others.values()][0],v=game.world.vehicles.find(q=>q.by===o.id||q.who===o.id);return v?JSON.stringify([v.id,v.rider===o.b.look,v.rider&&v.rider.shirt||v.rider&&v.rider.jacket]):'no bike'})()"); ok('friend sees his clothes on the bike',r.endswith('true') and 'true' in j,[r,j])
    await A.E("game.exitVehicle();0")
    # tape for both
    await A.E("for(const k of ['ch2Done','o2Start','o2Book','o2Shop','ch2Start','gunDone'])game.set(k,true);game.refreshNpcs();0")
    for i in range(14):
        await asyncio.sleep(.6)
        if await B.E("!!game.flag('ch2Done')"): break
        for w in (A,B):
            if await w.E('!!game.ui.say'): await w.pg.keyboard.press('KeyZ')
    await asyncio.sleep(1)
    t=[await w.E("!!game.world.noGo&&game.world.decor.some(d=>d.tape)&&__HOOKS.dress(game).some(q=>q.k==='tape')") for w in (A,B)]; ok('police tape for both',all(t),t)
    t=[await w.E("__HOOKS.dress(game).some(q=>q.k==='lunchlock')") for w in (A,B)]; ok('lunchbox for both',all(t),t)
    # a talk with a prop
    await A.until('!game.busy',6)
    await A.E("const r3=game.r3d;game.r3d=r3||{};void game.runScript(()=>game.say('(You take out the notebook and read it.)'));game.r3d=r3;0"); await asyncio.sleep(1.2)
    x=await A.E("JSON.stringify([game.player.prop&&game.player.prop.k,game.player.emote&&game.player.emote.id])"); y=await B.E(f"JSON.stringify([{OTH}.prop&&{OTH}.prop.k,{OTH}.emote&&{OTH}.emote.id])"); ok('friend sees what he holds',x==y and 'null' not in x[:7],[x,y])
    await A.pg.keyboard.press('KeyZ'); await asyncio.sleep(.5); await A.pg.keyboard.press('KeyZ')
if __name__=='__main__': go(f)
