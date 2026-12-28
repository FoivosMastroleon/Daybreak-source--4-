import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0")
    for m,x,y in (('xaravgi',19,20),('panorama',18,24),('mountain',30,40),('avenue',22,12),('stadium',29,16)):
        r=await E("""(async()=>{const t0=performance.now();game.save.time=780;game.loadMap('%s',%d,%d,'down');game.fade=game.fadeTarget=0;game.busy=false;game.frame(performance.now());const b=performance.now()-t0;for(let i=0;i<3;i++){game.lastTime=performance.now()-33;game.frame(performance.now())}
          const R=game.r3d.renderer;R.info.autoReset=false;R.info.reset();const gl=R.getContext(),px=new Uint8Array(4);const t=performance.now();for(let i=0;i<4;i++){game.lastTime=performance.now()-33;game.frame(performance.now());gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,px)}const d=(performance.now()-t)/4,c=R.info.render;const o='build '+Math.round(b)+' ms, frame '+Math.round(d)+' ms, '+Math.round(c.calls/4)+' draws, '+Math.round(c.triangles/4000)+'k tris drawn, textures '+R.info.memory.textures;R.info.autoReset=true;return o})()"""%(m,x,y)); P(m+': '+r)
run(f)
