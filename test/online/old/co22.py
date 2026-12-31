# online: everybody goes where he likes. A guest alone on a map runs it himself; when the host comes, he sees the host's street again
from co21 import two
from net_h import *
ST="JSON.stringify([game.coop.mapId(),game.coop.host?'H':'G',game.coop.alone,game.world.ents.filter(e=>!e.hidden).length,game.world.activeCars().length,!!game.busy,game.scene])"
async def moving(w):   # do the people on my map really walk?
    a=await w.E("JSON.stringify(game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.roam).map(e=>[e.id,Math.round(e.px),Math.round(e.py)]))"); await asyncio.sleep(3)
    b=await w.E("JSON.stringify(game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.roam).map(e=>[e.id,Math.round(e.px),Math.round(e.py)]))")
    A=dict((k,(x,y)) for k,x,y in json.loads(a)); return sum(1 for k,x,y in json.loads(b) if k in A and A[k]!=(x,y))
async def goto(w,m,x,y): await w.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'down'),'story');0")
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("game.set('seenAvenue');0")
    await goto(A,'xaravgi',22,24); await asyncio.sleep(1)
    for w in (A,B): await w.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0",15)
    await asyncio.sleep(2); print('start',await A.E(ST),await B.E(ST))
    # Bob goes to the avenue by himself
    await goto(B,'avenue',30,14); t=await B.until("game.coop.mapId()==='avenue'&&!game.busy&&game.fade===0",15); await asyncio.sleep(2.5)
    a,bb=json.loads(await A.E(ST)),json.loads(await B.E(ST)); ok('Bob went alone, Ann stayed',a[0]=='xaravgi' and bb[0]=='avenue',[a,bb])
    ok('Bob runs the avenue himself',bb[2] is True and bb[3]>3 and bb[4]>0,bb)
    n=await moving(B); ok('people walk there',n>0,n)
    n=await moving(A); ok('and on the square, for Ann',n>0,n)
    ok('Ann doesn\u2019t see Bob, Bob doesn\u2019t see Ann',not await A.E("[...game.coop.others.values()][0].here") and not await B.E("[...game.coop.others.values()][0].here"))
    # Bob punches somebody on his own street: it's handled there
    await B.until("!game.busy&&game.scene==='world'",10)
    r=await B.E("""(()=>{const p=game.player,e=game.world.ents.find(e=>!e.hidden&&e.def&&e.def.ped!==undefined&&!e.busy);if(!e)return 'nobody';p.px=e.px-12;p.py=e.py;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.dir='right';p.faceA=0;p.faceDir='right';p.moving=false;window.PE=e;window.HURT=0;const T=setInterval(()=>{if(e.hurtT>0||e.panic>0||e.downT>0||game.brawl)HURT=1},30);setTimeout(()=>clearInterval(T),2000);__input.down('x');setTimeout(()=>__input.up('x'),80);return e.id})()""")
    await asyncio.sleep(1.5); r2=await B.E("[HURT,game.scene,game.player.punchT,game.busy]"); ok('Bob\u2019s punch lands on his own street',r2[0]==1,[r,r2])
    await B.E("game.brawl&&(game.brawl.outcome='win',game.brawl.endT=0);0"); await asyncio.sleep(3)
    for _ in range(10):
        if not await B.E("game.busy||game.scene!=='world'"): break
        await B.E("game.ui.say&&__input.down('a');setTimeout(()=>__input.up('a'),60);0"); await asyncio.sleep(.6)
    # Ann comes to the avenue: Bob goes back to her pictures
    await goto(A,'avenue',28,14); await A.until("game.coop.mapId()==='avenue'&&!game.busy&&game.fade===0",15); t=await B.until("!game.coop.alone",12); await asyncio.sleep(3)
    a,bb=json.loads(await A.E(ST)),json.loads(await B.E(ST)); ok('Ann came: Bob sees her street',t is not None and bb[2] is False and abs(a[3]-bb[3])<5,[a,bb,t])
    ok('they see each other',await A.E("[...game.coop.others.values()][0].here") and await B.E("[...game.coop.others.values()][0].here"))
    ids=await A.E("JSON.stringify(game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.roam).map(e=>e.id).sort())"); ids2=await B.E("JSON.stringify(game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.roam).map(e=>e.id).sort())")
    common=len(set(json.loads(ids))&set(json.loads(ids2))); ok('the same people on both',common>=len(json.loads(ids))-2,[len(json.loads(ids)),len(json.loads(ids2)),common])
    # Ann leaves again: Bob takes over the avenue
    await goto(A,'xaravgi',22,24); await A.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0",15); t=await B.until("game.coop.alone",12); await asyncio.sleep(3)
    bb=json.loads(await B.E(ST)); ok('Ann left: Bob runs it again',t is not None and bb[2] is True and bb[3]>3,[bb,t])
    n=await moving(B); ok('people walk on',n>0,n)
    # the save knows where each one is
    await asyncio.sleep(2); r=await A.E("JSON.stringify(Object.values(game.coop.s.camp.players).map(p=>p.map))"); ok('the save has both places',r and 'xaravgi' in r and 'avenue' in r,r)
    # Bob comes to the square too
    await goto(B,'xaravgi',23,24); t=await B.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0&&!game.coop.alone",15); await asyncio.sleep(2)
    ok('Bob on the square sees Ann\u2019s street',t is not None and await B.E("[...game.coop.others.values()][0].here"),t)
go(f)
