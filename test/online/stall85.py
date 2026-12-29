from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0")
    J="""(async()=>{const gl=game.r3d.renderer.getContext(),C={},T={},P=WebGL2RenderingContext.prototype;const names=Object.getOwnPropertyNames(P).filter(k=>{try{return typeof P[k]==='function'}catch{return false}});
      for(const k of names){const f=P[k];gl[k]=function(...a){const t=performance.now();const r=/^draw(Arr|Ele)/.test(k)&&window.NODRAW?undefined:f.apply(gl,a);T[k]=(T[k]||0)+performance.now()-t;C[k]=(C[k]||0)+1;return r}}
      const X=CanvasRenderingContext2D.prototype;const xs=['drawImage','getImageData','putImageData','fillText','fill','stroke','fillRect','clearRect'];const keep={};for(const k of xs){keep[k]=X[k];X[k]=function(...a){const t=performance.now();const r=keep[k].apply(this,a);T['2d.'+k]=(T['2d.'+k]||0)+performance.now()-t;C['2d.'+k]=(C['2d.'+k]||0)+1;return r}}
      window.NODRAW=1;const t0=performance.now();for(let i=0;i<20;i++){game.lastTime=performance.now()-16.7;game.frame(performance.now())}const tot=(performance.now()-t0)/20;window.NODRAW=0;for(const k of names)delete gl[k];for(const k of xs)X[k]=keep[k];
      return 'frame '+tot.toFixed(1)+' ms: '+Object.entries(T).sort((a,b)=>b[1]-a[1]).slice(0,12).map(([k,v])=>k+' '+(v/20).toFixed(2)+'ms x'+(C[k]/20)).join(' | ')})()"""
    for m,x,y in (('xaravgi',19,20),('panorama',18,24),('xaravgi',19,20),('xaravgi',26,24)):
        await g.go(m,x,y,14); await E("st(.5)"); await E(J); print(m,await E(J),flush=True)
run(f)
