# online: a passer-by is the same person on both screens (looks, name, lines), also after changing area and coming back
from co21 import two
from net_h import *
Q="JSON.stringify(Object.fromEntries(game.world.ents.filter(e=>e.def&&e.def.ped!==undefined&&!e.hidden).map(e=>[e.id,[e.def.name,e.def.ped,e.def.look].join()])))"
async def same(A,B,n):
    a,b=json.loads(await A.E(Q)),json.loads(await B.E(Q)); k=[i for i in a if i in b]; bad=[(i,a[i],b[i]) for i in k if a[i]!=b[i]]; ok(n+f': {len(k)} passers-by, all the same',len(k)>3 and not bad,bad[:4] or [len(a),len(b)])
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("game.set('seenAvenue');0")
    await warp_all('xaravgi',22,24); await asyncio.sleep(4); await same(A,B,'square')
    await warp_all('avenue',22,12); await asyncio.sleep(4); await same(A,B,'avenue')
    await B.E("void game.runScript(()=>game.warp('xaravgi',22,24,'down'));0"); await asyncio.sleep(5); await B.E("void game.runScript(()=>game.warp('avenue',23,12,'down'));0"); await asyncio.sleep(5); await same(A,B,'friend went away and came back')
    await A.E("void game.runScript(()=>game.warp('xaravgi',22,24,'down'));0"); await asyncio.sleep(5); await A.E("void game.runScript(()=>game.warp('avenue',22,12,'down'));0"); await asyncio.sleep(5); await same(A,B,'host went away and came back')
if __name__=='__main__': go(f)
