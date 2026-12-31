import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    for q in [('xaravgi',18,30),('avenue',30,12),('panorama',24,17),('petarSt',10,9)]:
        t = time.time(); await g.go(q[0], q[1], q[2]); t1 = time.time() - t
        await g.shot('pf')
        print(q[0], 'load', round(t1,1), await g.E("""(() => { const r = game.r3d, R = r.renderer; R.info.autoReset = false; R.info.reset(); R.shadowMap.needsUpdate = true; R.setRenderTarget(null); R.render(r.scene, r.cam); const o = JSON.stringify(R.info.render) + ' geos ' + R.info.memory.geometries + ' tex ' + R.info.memory.textures; R.info.autoReset = true; let n = 0; r.w3.group.traverse(m => { if (m.isMesh) n++; }); return o + ' meshes in map ' + n; })()"""))
run(f)
