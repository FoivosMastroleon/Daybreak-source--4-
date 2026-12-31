# drop one of a thing from the bag; online the other one picks it up, even on another map
from co21 import two
from net_h import *
async def goto(w,m,x,y): await w.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'down'),'story');0"); await w.until(f"game.coop.mapId()==='{m}'&&!game.busy&&game.fade===0",15); await asyncio.sleep(1.5)
DROP="""(async(tab,id)=>{const {entries}=window.__inv;const e=entries(game,tab).find(q=>q.id===id&&!q.note);if(!e)return 'no entry';const r=window.__drops.dropOne(game,e);return r})"""
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("game.set('seenAvenue');game.save.gearBag=game.save.gearBag||{};game.save.gearBag.aviators=2;game.save.bag.cola=3;0")
    await goto(A,'xaravgi',22,24); await goto(B,'xaravgi',24,24)
    r=await A.E(DROP+"(1,'aviators')"); n=await A.E("game.save.gearBag.aviators"); ok('Ann drops one of her two aviators',r is True and n==1,[r,n])
    t=await B.until("window.__drops.dropsOf(game).some(d=>d.key==='aviators')",6); ok('Bob sees it lying there',t is not None,t)
    d=await B.E("JSON.stringify(window.__drops.dropsOf(game)[0])"); d=json.loads(d)
    v=await B.E(f"(()=>{{const p=game.player;p.px={d['x']}-8-8;p.py={d['y']}-9;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.dir='right';p.faceA=0;p.faceDir='right';p.moving=false;p.z=p.zFrom=0;const a=game.findAct();return a&&a.verb}})()")
    ok('Bob: Pick up Aviators',v=='Pick up Aviators',v)
    await B.E("game.findAct().run();0"); t=await B.until("(game.save.gearBag||{}).aviators===3",6); ok('Bob has them now',t is not None,t)
    t=await A.until("!window.__drops.dropsOf(game).length",6); ok('and they are gone for Ann too',t is not None)
    # a snack on the avenue, picked up later by Bob
    await goto(A,'avenue',30,14); r=await A.E(DROP+"(0,'cola')"); ok('Ann drops a cola on the avenue',r is True and await A.E("game.save.bag.cola")==2)
    await asyncio.sleep(2); ok('Bob on the square knows about it',await B.E("window.__drops.dropsOf(game).some(d=>d.key==='cola'&&d.m==='avenue')"))
    await goto(A,'xaravgi',20,24); await goto(B,'avenue',28,14)
    d=json.loads(await B.E("JSON.stringify(window.__drops.dropsOf(game).find(d=>d.key==='cola'))"))
    c0=await B.E("game.save.bag.cola||0"); await B.E(f"(()=>{{const p=game.player;p.px={d['x']}-8-8;p.py={d['y']}-9;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.dir='right';p.faceA=0;p.faceDir='right';p.moving=false;p.z=p.zFrom=0;const a=game.findAct();a&&a.run();return a&&a.verb}})()")
    t=await B.until(f"(game.save.bag.cola||0)==={c0+1}",6); ok('Bob picks it up on the avenue',t is not None,t)
    # what a friend can't drop
    r=await A.E("(()=>{const e=window.__inv.entries(game,2)[0];return e?window.__drops.whyNot(game,e):'none'})()"); print('key item:',r)
    await asyncio.sleep(2); ok('the save is clean',await A.E("window.__drops.dropsOf(game).length")==0)
go(f)
