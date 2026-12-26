from mt_h import *
MAPS=['xaravgi','avenue','panorama','forest','mountain','petarSt','lantern','stadium','canal','harbor','rustworks','hollow','overlook','kritisSt','kormazSt','paliatzi','sewers','moon']
async def f(g):
    await setup(g)
    await g.E("""window.MASK=(Y0=.35,Y1=1.25)=>{const R=game.r3d,w=game.world,S=1.5/16,W=w.w*16,H=w.h*16,m=new Float32Array(W*H);let tri=0;const T3=R.scene.position.constructor,M4=R.scene.matrixWorld.constructor;const a=new T3,b=new T3,c=new T3,im=new M4,mm=new M4;
      const put=(x,z,y)=>{const i=Math.floor(x/S),j=Math.floor(z/S);if(i>=0&&j>=0&&i<W&&j<H)m[j*W+i]=Math.max(m[j*W+i],y)};
      const doT=()=>{const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y);if(hi<Y0||lo>Y1+4)return;tri++;const L=Math.max(Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y),Math.hypot(a.x-c.x,a.z-c.z,a.y-c.y),Math.hypot(b.x-c.x,b.z-c.z,b.y-c.y));const n=Math.min(260,Math.ceil(L/.09)+1);for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,t=1-u-v,y=a.y*t+b.y*u+c.y*v;{const e=R.w3.el(a.x*t+b.x*u+c.x*v,a.z*t+b.z*u+c.z*v);put(a.x*t+b.x*u+c.x*v,a.z*t+b.z*u+c.z*v,y-e)}}};
      const names={};R.w3.group.updateMatrixWorld(true);R.w3.group.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const mt=Array.isArray(o.material)?o.material[0]:o.material;if(mt&&(mt.blending===2||(mt.transparent&&mt.opacity<.35)||mt.alphaTest>0&&/grass/i.test(o.name||'')))return;if(/grass|blade/i.test(o.name||''))return;const p=o.geometry.attributes.position,ix=o.geometry.index,cnt=ix?ix.count:p.count,N=o.isInstancedMesh?o.count:1;if(N*cnt>6e6){names['skip '+(o.name||o.type)+N+'x'+cnt]=1;return}
        for(let q=0;q<N;q++){mm.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(q,im);mm.multiply(im)}for(let i=0;i+2<cnt;i+=3){a.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(mm);b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(mm);c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(mm);doT()}}});return {m,W,H,tri,names}};
     window.HT=()=>{const w=game.world,r=MASK(-1,30);const o={};for(const s of w.shapes){const v=[];for(let y=Math.ceil(s.y0+1);y<s.y1-1;y++)for(let x=Math.ceil(s.x0+1);x<s.x1-1;x++)v.push(r.m[y*r.W+x]);if(!v.length)continue;v.sort((a,b)=>a-b);const q=p=>v[Math.min(v.length-1,Math.floor(p*v.length))];(o[s.t]=o[s.t]||[]).push([q(.1),q(.5),q(.9),(s.x1-s.x0),(s.y1-s.y0)])}return o};0""")
    al={}
    for m in MAPS+['dream']:
        await g.E(f"game.loadMap('{m}',5,5,'down');0"); await g.shot('zz',1,False)
        for k,v in (await g.E("HT()")).items(): al.setdefault(k,[]).extend(v)
    import statistics
    for k in sorted(al): v=al[k]; P(f"{k:13s} n{len(v):3d} top p10 {statistics.median([e[0] for e in v]):.2f} p50 {statistics.median([e[1] for e in v]):.2f} p90 {statistics.median([e[2] for e in v]):.2f}  size {v[0][3]:.0f}x{v[0][4]:.0f}")
run(f)
