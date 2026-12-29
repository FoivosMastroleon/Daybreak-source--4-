# the pacing: steps down when the card is slow, comes back when it isn't, doesn't see-saw; the readout; avatar pictures arrive
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;window.__noAdapt=false;0"); await g.go('petarSt',12,8,14); bad=[]
    def ok(n,c,d=''):
        P(('ok   ' if c else 'FAIL ')+n+' '+str(d)); 
        if not c: bad.append(n)
    S="JSON.stringify([game.r3d.pace.step,game.r3d.sun.shadow.mapSize.x,game.r3d.quality,game.r3d.rp.ao,game.r3d.blurOk])"
    ok('timer or none',True,await E("[!!game.r3d.pace.ext,game.r3d.pace.gpu.toFixed(1),game.r3d.pace.cpu.toFixed(1)].join()"))
    await E("(()=>{const p=game.r3d.pace;p.ext=null;p.box&&p.show(false);window.SIM=(gpu,sec)=>{p.gpu=gpu;for(let t=0;t<sec;t+=1/60){p.gpu=typeof GP==='function'?GP(p):gpu;p.update(1/60,'x')}};0})()")
    await E("SIM(8,30)"); ok('fast card: best picture',await E("game.r3d.pace.step")==0)
    await E("SIM(17,2.5)"); ok('17 ms: one step',await E("game.r3d.pace.step")==1,await E(S))
    await E("SIM(24,30)"); ok('24 ms: all the way',await E("game.r3d.pace.step")==5,await E(S)); await g.shot('p_low',2)
    await E("SIM(6,200)"); ok('room again: back to the top',await E("game.r3d.pace.step")==0,await E(S)); await g.shot('p_high',2)
    n=await E("(()=>{const p=game.r3d.pace;let n=0;const s0=p.set.bind(p);p.set=k=>{n++;s0(k)};window.GP=p=>[17,14,8.5,7,6,5][p.step];SIM(0,600);window.GP=null;return n})()"); ok('no see-saw in ten minutes',n<=9,n)
    await E("game.r3d.pace.show(true);0"); await g.shot('p_box',3,hud=True); await E("game.r3d.pace.tick=1;game.r3d.pace.update(.016,'x')"); ok('readout',await E("/FPS/.test(document.getElementById('stage').innerText)"),await E("document.getElementById('stage').innerText")); await E("game.r3d.pace.show(false);0"); ok('readout off',not await E("/FPS/.test(document.getElementById('stage').innerText)"))
    for i in range(30): await g.shot('_w',6)if i%10==0 else await E("(async()=>{for(let i=0;i<6;i++){game.lastTime=performance.now()-16;game.frame(performance.now());await new Promise(r=>setTimeout(r,30))}})()")
    r=await E("(()=>{const c=[...game.r3d.shotC.values()].map(l=>l.length);const m=[...game.r3d.shotC.values()][0][3];const d=m.getContext('2d').getImageData(0,0,m.width,m.height).data;let s=0;for(let i=3;i<d.length;i+=4)s+=d[i]>0;return JSON.stringify([c,game.r3d.back.length,s/(d.length/4)])})()"); ok('avatar pictures arrive',__import__('json').loads(r)[0][0]>=60 and __import__('json').loads(r)[2]>.2,r)
    P('FAILED '+str(bad) if bad else 'ALL OK')
run(f)
