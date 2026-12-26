from mt_h import *
MAPS=['xaravgi','avenue','panorama','forest','mountain','petarSt','lantern','stadium','canal','harbor','rustworks','hollow','overlook','kritisSt','kormazSt','paliatzi','sewers','moon']
async def f(g):
    await setup(g)
    await g.E("""window.MASK=(Y0=.35,Y1=1.25)=>{const R=game.r3d,w=game.world,S=1.5/16,W=w.w*16,H=w.h*16,m=new Uint8Array(W*H);let tri=0;const T3=R.scene.position.constructor,M4=R.scene.matrixWorld.constructor;const a=new T3,b=new T3,c=new T3,im=new M4,mm=new M4;
      const put=(x,z)=>{const i=Math.floor(x/S),j=Math.floor(z/S);if(i>=0&&j>=0&&i<W&&j<H)m[j*W+i]=1};
      const doT=()=>{const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y);if(hi<Y0||lo>Y1)return;tri++;const L=Math.max(Math.hypot(a.x-b.x,a.z-b.z,a.y-b.y),Math.hypot(a.x-c.x,a.z-c.z,a.y-c.y),Math.hypot(b.x-c.x,b.z-c.z,b.y-c.y));const n=Math.min(260,Math.ceil(L/.09)+1);for(let i=0;i<=n;i++)for(let j=0;j<=n-i;j++){const u=i/n,v=j/n,t=1-u-v,y=a.y*t+b.y*u+c.y*v;if(y<Y0||y>Y1)continue;put(a.x*t+b.x*u+c.x*v,a.z*t+b.z*u+c.z*v)}};
      const names={};R.w3.group.updateMatrixWorld(true);R.w3.group.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position)return;const mt=Array.isArray(o.material)?o.material[0]:o.material;if(mt&&(mt.blending===2||(mt.transparent&&mt.opacity<.35)||mt.alphaTest>0&&/grass/i.test(o.name||'')))return;if(/grass|blade/i.test(o.name||''))return;const p=o.geometry.attributes.position,ix=o.geometry.index,cnt=ix?ix.count:p.count,N=o.isInstancedMesh?o.count:1;if(N*cnt>6e6){names['skip '+(o.name||o.type)+N+'x'+cnt]=1;return}
        for(let q=0;q<N;q++){mm.copy(o.matrixWorld);if(o.isInstancedMesh){o.getMatrixAt(q,im);mm.multiply(im)}for(let i=0;i+2<cnt;i+=3){a.fromBufferAttribute(p,ix?ix.getX(i):i).applyMatrix4(mm);b.fromBufferAttribute(p,ix?ix.getX(i+1):i+1).applyMatrix4(mm);c.fromBufferAttribute(p,ix?ix.getX(i+2):i+2).applyMatrix4(mm);doT()}}});return {m,W,H,tri,names}};
     window.CMP=()=>{const w=game.world,{m,W,H,tri,names}=MASK();window.LM=m;const by={};let walls=[0,0,0,0,0,0,0,0,0,0,0,0,0];
       const objs=w.def.objs.filter(o=>o.t!=='car'&&o.t!=='bike'&&o.t!=='scooter');
       for(const s of w.shapes){const k=s.t;let ex=[0,0,0,0];const cx=(s.x0+s.x1)/2|0,cy=(s.y0+s.y1)/2|0;const scan=(x,y,dx,dy)=>{let last=0;for(let d=0;d<14;d++){const X=Math.floor(x+dx*d),Y=Math.floor(y+dy*d);if(X<0||Y<0||X>=W||Y>=H)break;if(w.full[(Y>>4)*w.w+(X>>4)])break;let hit=0;for(let e=-3;e<=3;e++){const xx=X+(dy?e:0),yy=Y+(dx?e:0);if(xx>=0&&yy>=0&&xx<W&&yy<H&&m[yy*W+xx])hit=1}if(hit)last=d+1;else if(d-last>2)break}return last};
         ex=[scan(s.x0,cy,-1,0),scan(s.x1,cy,1,0),scan(cx,s.y0,0,-1),scan(cx,s.y1,0,1)];const q=by[k]=by[k]||{n:0,l:0,r:0,u:0,d:0};q.n++;q.l=Math.max(q.l,ex[0]);q.r=Math.max(q.r,ex[1]);q.u=Math.max(q.u,ex[2]);q.d=Math.max(q.d,ex[3])}
       // walls: how far does something stick out in front of a full tile
       const wl={d:{},u:{},l:{},r:{}};for(let y=0;y<w.h;y++)for(let x=0;x<w.w;x++){if(!w.full[y*w.w+x])continue;for(const [n,dx,dy] of [['d',0,1],['u',0,-1],['l',-1,0],['r',1,0]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=w.w||Y>=w.h||w.full[Y*w.w+X]||w.shapeAt[Y*w.w+X].length)continue;let mx=0;for(let e=1;e<15;e++)for(let d=0;d<12;d++){const px=dx?(dx>0?X*16+d:X*16+15-d):x*16+e,py=dy?(dy>0?Y*16+d:Y*16+15-d):y*16+e;if(m[py*W+px]&&d<=mx+2)mx=Math.max(mx,d+1)}wl[n][mx]=(wl[n][mx]||0)+1}}
       return {tri,names,by,wl}};0""")
    allb={}
    for m in MAPS:
        await g.E(f"game.loadMap('{m}',5,5,'down');0"); await g.shot('zz',1,False)
        r=await g.E("CMP()"); P(m+' tri '+str(r['tri'])+' '+' '.join(r['names'])+' walls '+json.dumps(r['wl']))
        for k,v in r['by'].items():
            q=allb.setdefault(k,dict(n=0,l=0,r=0,u=0,d=0)); q['n']+=v['n']
            for z in 'lrud': q[z]=max(q[z],v[z])
    for k,v in sorted(allb.items(),key=lambda t:-max(t[1][z] for z in 'lrud')): P(f"{k} n{v['n']} out L{v['l']} R{v['r']} U{v['u']} D{v['d']}")
run(f)
