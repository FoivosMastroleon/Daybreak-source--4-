from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0"); r=[]
    for k in range(3):
        for m in ('xaravgi','panorama','avenue','kritisSt','hollow','harbor'):
            await g.go(m,20,10,13); await E("(()=>{game.lastTime=performance.now()-33;game.frame(performance.now())})()")
        r.append(await E("JSON.stringify([game.r3d.renderer.info.memory.textures,game.r3d.renderer.info.memory.geometries,game.r3d.worlds.size,Math.round(performance.memory?.usedJSHeapSize/1e6)])"))
    P('rounds '+' '.join(r))
run(f)
