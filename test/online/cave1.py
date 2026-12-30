import sys
from ck_h import *
TAG=sys.argv[1]; LAY=int(sys.argv[2]) if len(sys.argv)>2 else 4
SP=[(14,8),(5,8),(22,8),(5,14),(14,15),(22,15)]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await E("game.set('ch2Start');game.set('job_trance','active');game.set('trPass');game.set('trIn');game.set('trD',%d);%s0"%(min(3,LAY),"game.set('trDone');" if LAY==4 else ''))
    await g.go('cave',14,8,14); await E(ADV); ims=[]
    for i,(x,y) in enumerate(SP):
        await E(f"(()=>{{const w=game.world;let b=[{x},{y}];for(let r=0;r<4;r++)for(let j=-r;j<=r;j++)for(let i=-r;i<=r;i++)if(!w.solid[({y}+j)*w.w+{x}+i]){{b=[{x}+i,{y}+j];r=9;j=9;i=99}}at(b[0],b[1],'down')}})()")
        ims.append((await pic(g,60 if i else 90,(0,0,1200,880))).resize((900,660))); print(i,flush=True)
    sheet([ims[:3],ims[3:]],'cave_'+TAG)
    print(await E("(async()=>{const i=game.r3d.renderer.info;i.autoReset=false;i.reset();await adv(1);const r=[i.render.calls,i.render.triangles];i.autoReset=true;return JSON.stringify(r)})()"))
    print('js ms per frame',await E("(async()=>{const a=Date.now();await adv(60,false);return (Date.now()-a)/60})()"),flush=True)
run(f)
