from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    for hr in (9,13,17):
        await g.go('xaravgi',14,14,hr); await g.E("fr(4)")
        print(hr, await g.E("""(()=>{const b=game.world.def.objs.filter(o=>o.t==='bench');return game.world.ents.filter(e=>!e.hidden&&(e.sitK>0||e.seat||b.some(o=>Math.abs(e.px/16-o.x-0.5)<1.6&&Math.abs(e.py/16-o.y-0.3)<1.6))).map(e=>[e.id,(e.px/16).toFixed(2),(e.py/16).toFixed(2),e.dir,(e.sitK||0).toFixed(2),e.seat?'seat':'',e.act||'',e.walk?'walk':'',e.moving?'mov':''].join(':')).join(' | ')})()"""))
run(f)
