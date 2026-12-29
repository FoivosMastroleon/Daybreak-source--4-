# review: every area photographed twice + what a picture costs, pass by pass. python3 rev85.py <tag> [map...]
import sys,json
from strip import *
tag=sys.argv[1]; want=sys.argv[2:]
COST=r"""(()=>{const R=game.r3d.renderer,I=R.info,r=game.r3d,gl=R.getContext();I.autoReset=false;I.reset();let sh=0,main=0,n=0;
 const o=R.render.bind(R),L=[];const sm=R.shadowMap.render.bind(R.shadowMap);R.shadowMap.render=function(a,b,c){const q=I.render.calls;sm(a,b,c);sh+=I.render.calls-q};R.render=function(s,c){const q=I.render.calls,s0=sh;o(s,c);const d=I.render.calls-q-(sh-s0);if(d>5)L.push(d);n++};
 game.lastTime=performance.now()-16;game.frame(performance.now());delete R.shadowMap.render;R.shadowMap.render=sm;R.render=o;const c=I.render.calls,t=I.render.triangles;I.autoReset=true;
 let pe=0,mats=new Set(),tr=0;for(const it of r.insts.values())it.k.root.traverseVisible(o=>{if(o.isMesh)pe++});r.scene.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>mats.add(m))});
 return [c,Math.round(t/1000),sh,L.join('+'),n,r.insts.size,pe,mats.size,I.programs.length,I.memory.textures,I.memory.geometries,Math.round(r.buildMs||0)]})()"""
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0")
    ms=json.loads(await E("JSON.stringify(Object.values(game.maps).map(m=>[m.id,m.w,m.h,!!m.indoor]))")); ims=[]; P('map calls ktris shadow main passes people pmeshes mats progs tex geos build')
    for m,w,h,ind in ms:
        if want and m not in want: continue
        for k,(x,y) in enumerate([(w//2,h//2)] if ind else [(w//2,h//2),(w//4,h//3)]):
            await g.go(m,x,y,14); await E("(()=>{const w=game.world,p=game.player;let b=null,bd=1e9;for(let y=1;y<w.h-1;y++)for(let x=1;x<w.w-1;x++)if(!w.blocked(x,y,p)){const d=Math.hypot(x-%d,y-%d);if(d<bd){bd=d;b=[x,y]}}if(b)at(b[0],b[1],'down')})();st(.3)"%(x,y))
            n=f'v_{m}{k}_{tag}'; await g.shot(n,3,hud=False); c=await E(COST); print(m+str(k),*c,flush=True); ims.append((m+str(k),D+n+'.jpg'))
    c=4
    for p in range(0,len(ims),12):
        I=ims[p:p+12]; o=Image.new('RGB',(c*640,((len(I)+c-1)//c)*473)); d=__import__('PIL.ImageDraw',fromlist=['x']).Draw(o)
        for i,(n,q) in enumerate(I): o.paste(Image.open(q).convert('RGB').resize((640,473)),((i%c)*640,(i//c)*473)); d.text(((i%c)*640+8,(i//c)*473+452),n,fill=(255,255,0))
        o.save(D+f'rev_{tag}_{p//12}.jpg',quality=86)
run(f)
