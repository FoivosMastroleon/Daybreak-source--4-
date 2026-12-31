from strip import *
async def f(g):
    E=g.E; await setup(g); P(await E("""(()=>{const r=game.r3d,A=[];const ks=Object.keys(LOOKS).filter(k=>!LOOKS[k].beast);for(let q=0;q<2;q++)for(let i=0;i<70;i++){const o={},k=ks[i%ks.length],t=performance.now();r.charFor(o,LOOKS[k],'t'+q+i);A.push([performance.now()-t,k]);r.insts.get(o)&&r.release(o,r.insts.get(o))}const B=A.slice(70).sort((a,b)=>a[0]-b[0]);return 'second time round: median '+B[35][0].toFixed(1)+' worst '+B.slice(-4).map(b=>b[1]+' '+b[0].toFixed(0)).join(',')+' pool '+r.spare})()"""))
    c=await g.pg.context.new_cdp_session(g.pg); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval',{'interval':200}); await c.send('Profiler.start')
    await E("(()=>{const r=game.r3d;const ks=Object.keys(LOOKS).filter(k=>!LOOKS[k].beast);for(let i=0;i<60;i++){const o={};r.charFor(o,LOOKS[ks[i%ks.length]],'z'+i);r.release(o,r.insts.get(o))}})()"); p=(await c.send('Profiler.stop'))['profile']; N={n['id']:n for n in p['nodes']}; S={}; t=0
    for s,d in zip(p['samples'],p['timeDeltas']): k=N[s]['callFrame']['functionName']+':'+str(N[s]['callFrame']['lineNumber']); S[k]=S.get(k,0)+d; t+=d
    print(' | '.join(f'{k} {v/t*100:.0f}%' for k,v in sorted(S.items(),key=lambda a:-a[1])[:14]))
run(f)
