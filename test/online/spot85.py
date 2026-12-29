# close pictures of chosen spots: python3 spot85.py <tag> map,x,y,hour[,dist] ...
import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0"); ims=[]
    for a in sys.argv[2:]:
        q=a.split(','); m,x,y,h=q[0],float(q[1]),float(q[2]),float(q[3]); await g.go(m,int(x),int(y),h); await E("st(.3)")
        if len(q)>4: await E(f"(()=>{{const r=game.r3d;if(!r._cam){{r._cam=r.camera.bind(r);}}r.camera=(...a)=>{{r._cam(...a);r.dist={q[4]};const k={q[4]}/Math.max(1,r.cam.position.distanceTo(r.target));r.cam.position.lerpVectors(r.target,r.cam.position,k);r.cam.updateMatrixWorld()}}}})();0")
        n='sp%d'%len(ims); await g.shot(n,4,hud=False); ims.append(Image.open(D+n+'.jpg').convert('RGB'))
        if len(q)>4: await E("game.r3d.camera=game.r3d._cam;0")
    w,h=ims[0].size; k=900/w; c=2; o=Image.new('RGB',(1800,int(h*k)*((len(ims)+1)//2)))
    for i,x in enumerate(ims): o.paste(x.resize((900,int(h*k))),(i%2*900,i//2*int(h*k)))
    o.save(D+'spot_'+sys.argv[1]+'.jpg',quality=90)
run(f)
