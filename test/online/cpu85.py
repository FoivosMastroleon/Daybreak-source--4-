# what a frame costs on the processor (drawing itself switched off), and where. python3 cpu85.py [prof]
import sys,json
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0"); prof='prof' in sys.argv
    await E("(()=>{const gl=game.r3d.renderer.getContext();for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])gl['_'+k]=gl[k];window.OFF=v=>{for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])gl[k]=v?()=>{}:gl['_'+k]};0})()")
    RUN="""(async()=>{const L=[];OFF(1);for(let i=0;i<%d;i++){game.lastTime=performance.now()-16.7;const t=performance.now();game.frame(performance.now());L.push(performance.now()-t);if(i%%20===0)await new Promise(r=>setTimeout(r,0))}OFF(0);L.sort((a,b)=>a-b);const r3=[L[L.length>>1],L[Math.floor(L.length*.95)],L[L.length-1]].map(x=>+x.toFixed(1));return r3.join(' ')})()"""
    for m,x,y in [('xaravgi',19,20),('panorama',18,24),('mountain',30,40),('avenue',22,12),('cave',13,15),('restaurant',6,6)]:
        await g.go(m,x,y,14); await E("st(.5)"); await E(RUN%30); P(m,) if 0 else None; r=await E(RUN%150); print(m,'median / 95% / worst ms:',r,await E("(()=>{let u=0;return ''})()"),flush=True)
        if prof and m in('xaravgi','cave'):
            c=await g.pg.context.new_cdp_session(g.pg); await c.send('Profiler.enable'); await c.send('Profiler.setSamplingInterval',{'interval':200}); await c.send('Profiler.start'); await E(RUN%200); p=(await c.send('Profiler.stop'))['profile']
            N={n['id']:n for n in p['nodes']}; self={}; dt=p['timeDeltas']; tot=0
            for s,d in zip(p['samples'],dt):
                q=N[s]['callFrame']; k=q['functionName']+':'+str(q['lineNumber'])+':'+str(q['columnNumber']); self[k]=self.get(k,0)+d; tot+=d
            print('  self:',' | '.join(f'{k} {v/tot*100:.1f}%' for k,v in sorted(self.items(),key=lambda a:-a[1])[:28]))
            inc={}
            par={}
            for n in p['nodes']:
                for ch in n.get('children',[]): par[ch]=n['id']
            for s,d in zip(p['samples'],dt):
                seen=set(); i=s
                while i:
                    q=N[i]['callFrame']['functionName']
                    if q and q not in seen: inc[q]=inc.get(q,0)+d; seen.add(q)
                    i=par.get(i)
            print('  total:',' | '.join(f'{k} {v/tot*100:.0f}%' for k,v in sorted(inc.items(),key=lambda a:-a[1])[:45]))
run(f)
