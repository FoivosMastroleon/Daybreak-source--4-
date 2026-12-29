import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); P(await E("""(()=>{const r=game.r3d,A=[];const ks=Object.keys(LOOKS).filter(k=>!LOOKS[k].beast&&LOOKS[k].kind!=='dog');for(let i=0;i<60;i++){const o={},k=ks[i%ks.length],t=performance.now();r.charFor(o,LOOKS[k],'t'+i);A.push(performance.now()-t);r.insts.get(o)&&r.release(o,r.insts.get(o))}A.sort((a,b)=>a-b);return 'one person: median '+A[30].toFixed(1)+' ms, slowest '+A[59].toFixed(1)})()"""))
run(f)
