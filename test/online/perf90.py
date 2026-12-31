import json,os
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0")
    await E("""window.meas=async()=>{const R=game.r3d,i=R.r||R.renderer;let ri=null;for(const k in R){if(R[k]&&R[k].info&&R[k].info.render){ri=R[k];break}}ri.info.autoReset=false;ri.info.reset();await __one();const o={calls:ri.info.render.calls,tris:Math.round(ri.info.render.triangles/1000),geo:ri.info.memory.geometries,tex:ri.info.memory.textures,near:window.__near?__near.near(game).length:0};let t=performance.now();for(let k=0;k<60;k++)game.update(1/60);o.upd=+((performance.now()-t)/60).toFixed(2);let n=0;R.scene.traverse(()=>n++);o.objs=n;o.heap=Math.round((performance.memory||{}).usedJSHeapSize/1e6);return JSON.stringify(o)};window.__one=async()=>{game.lastTime=performance.now()-33;game.blind=false;game.frame(performance.now());game.blind=true;await new Promise(r=>setTimeout(r,0))};0""")
    for m,x,y,h in [('xaravgi',25,22,15),('xaravgi',25,22,22),('xaravgi',52,7,15),('panorama',30,20,15),('mountain',30,30,15),('stadium',5,8,21)]:
        await g.go(m,x,y,h); await E("st(2.5)"); await E("(async()=>{for(let i=0;i<40;i++)await __one()})()"); print(m,x,y,h,await E("meas()"),flush=True)
run(f)
