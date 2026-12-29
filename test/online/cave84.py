import sys
from strip import *
tag=sys.argv[1]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;for(const k of ['ch2Start','trIn','trPass','trDJ'])game.set(k);game.set('trD',3);0"); L=[]
    for n,m,x,y in (('dj','cave',14,8),('djl','cave',7,9),('djr','cave',21,12),('sq','xaravgi',17,22),('mt','mountain',41,46)):
        await g.go(m,x,y,15); await E("st(1)"); await g.shot(f'a_{n}_{tag}',4,hud=True); L.append(n)
        P(n+' '+str(await E("(()=>{const r=game.r3d.renderer,i=r.info;i.autoReset=false;i.reset();const t=performance.now();for(let k=0;k<4;k++){game.lastTime=performance.now()-16;game.frame(performance.now())}const q=[Math.round((performance.now()-t)/4),Math.round(i.render.calls/4),Math.round(i.render.triangles/4)];i.autoReset=true;return JSON.stringify(q)})()")))
run(f)
