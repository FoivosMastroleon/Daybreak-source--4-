# before/after pictures of every outdoor area, with the cost of a frame. python3 gfx80.py <tag> [place...]
import json
import sys
from strip import *
PL=[('tr1','xaravgi',26,6),('tr2','mountain',30,40),('sq1','xaravgi',19,20),('sq2','xaravgi',18,29),('sq3','xaravgi',38,37),('sq4','xaravgi',12,42),('pk1','panorama',18,24),('pk2','panorama',30,18),('pk3','panorama',8,12),('av1','avenue',22,12),('pb1','petarSt',12,8),('rs1','kormazSt',16,11)]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0"); tag=sys.argv[1]; want=sys.argv[2:]
    ms=json.loads(await E("JSON.stringify(Object.values(game.maps).filter(m=>!m.indoor).map(m=>[m.id,m.name,m.w,m.h,m.mood||0,m.objs.length]))")); P(ms) if tag=='before' else None
    L=list(PL)
    for m in ([] if 'few' in want else ms):
        if m[0] not in [p[1] for p in PL]: L.append((m[0],m[0],m[2]//2,m[3]//2)); L.append((m[0]+'2',m[0],m[2]//4,m[3]*2//3))
    ims=[]
    for n,m,x,y in L:
        if want and want!=['few'] and not any(n.startswith(w) for w in want): continue
        try:
            await g.go(m,x,y,13); await E("(()=>{const w=game.world,p=game.player;let b=null,bd=1e9;for(let y=1;y<w.h-1;y++)for(let x=1;x<w.w-1;x++)if(!w.blocked(x,y,p)){const d=Math.hypot(x-%d,y-%d);if(d<bd){bd=d;b=[x,y]}}if(b)at(b[0],b[1],'down')})();st(.2)"%(x,y))
            await g.shot('g_'+n+'_'+tag,3)
            P(n,)if 0 else P(n+' '+await E("(()=>{const i=game.r3d.renderer.info,r=game.r3d;let tr=0,dc=0,me=0;game.r3d.w3.group.traverseVisible(o=>{if(o.isMesh){me++;const g=o.geometry,n=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);tr+=n}});return Math.round(tr/1000)+'k tris in the scene, '+me+' meshes, '+Math.round(game.r3d.buildMs||0)+' ms'})()")); ims.append((n,D+'g_'+n+'_'+tag+'.jpg'))
        except Exception as e: P(n+' FAIL '+str(e)[:200])
    c=3; o=Image.new('RGB',(c*640,((len(ims)+c-1)//c)*473))
    for i,(n,p) in enumerate(ims): o.paste(Image.open(p).convert('RGB').resize((640,473)),((i%c)*640,(i//c)*473))
    o.save(D+'gfx_'+tag+'.jpg',quality=86)
run(f)
