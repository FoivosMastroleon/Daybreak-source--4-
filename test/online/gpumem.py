# travelling between areas with the 3D on: do geometries and textures pile up?
from mt_h import *
async def f(g):
    await setup(g)
    maps=['xaravgi','avenue','panorama','petarSt','harbor','paliatzi','kritisSt','canal']
    for i in range(16):
        m=maps[i%len(maps)]; await g.go(m,10,10,15); await g.shot('gm',2)
        print(i,m,await g.E("(()=>{const r=game.r3d.renderer.info;return JSON.stringify([r.memory.geometries,r.memory.textures,r.programs.length,Math.round(performance.memory.usedJSHeapSize/1e6),Object.keys(game.worlds).length,game.r3d.scene.children.length])})()"),flush=True)
run(f)
