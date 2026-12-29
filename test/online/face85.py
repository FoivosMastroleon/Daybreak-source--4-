# blink, open mouth, pointing finger, flash, fade: the things that move inside a face
import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('restaurant',6,5,14); ims=[]
    await E("""window.PIC=(async(fn)=>{const r=game.r3d,p=game.player;const it=r.insts.get(p)||r.insts.get(game.bodies[game.me])||[...r.insts.values()].find(i=>i.look===game.playerLook())||[...r.insts.values()][0];fn(it);it.k.root.updateMatrixWorld(true);const c=r.cam.clone();const T=r.scene;const V=c.position;const h=it.k.head.getWorldPosition(V.clone());const D=it.k.spine.getWorldDirection(V.clone()).multiplyScalar(-(window.CZ||1.9));const yw=window.YW||0.35;const dx=D.x*Math.cos(yw)-D.z*Math.sin(yw),dz=D.x*Math.sin(yw)+D.z*Math.cos(yw);c.position.set(h.x+dx,h.y+0.12,h.z+dz);c.lookAt(h.x,h.y-(window.CY||0.02),h.z);c.fov=30;c.aspect=1;c.updateProjectionMatrix();c.updateMatrixWorld();const R=r.renderer,W=420;const RT=new (r.comp.renderTarget1.constructor)(W,W,{samples:4});RT.texture.colorSpace='srgb';const pt=R.getRenderTarget();R.shadowMap.needsUpdate=true;R.setRenderTarget(RT);R.clear();R.render(T,c);const b=new Uint8Array(W*W*4);R.readRenderTargetPixels(RT,0,0,W,W,b);R.setRenderTarget(pt);RT.dispose();const cv=document.createElement('canvas');cv.width=cv.height=W;const x=cv.getContext('2d'),im=x.createImageData(W,W);for(let y=0;y<W;y++)im.data.set(b.subarray((W-1-y)*W*4,(W-y)*W*4),y*W*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return cv.toDataURL('image/png').split(',')[1]});0""")
    import base64,io
    await E("for(const it of game.r3d.insts.values())it.A.talk=false;0")
    S=[('rest',"it=>{}"),('blink',"it=>{for(const l of it.k.lids)l.rotation.x=-1.4}"),('talk',"it=>{for(const l of it.k.lids)l.rotation.x=0;it.k.talk.open.visible=true;it.k.talk.line.visible=false;it.k.talk.open.scale.set(1,1,1)}"),('flash',"it=>{it.k.talk.open.visible=false;it.k.talk.line.visible=true;game.r3d.setFlash(it,.42)}"),('after',"it=>{game.r3d.setFlash(it,0)}"),('fade',"it=>{game.r3d.setFade(it,.4)}"),('solid',"it=>{game.r3d.setFade(it,1)}"),
       ('neck',"it=>{window.CZ=.95;window.CY=.32}"),('hand',"it=>{window.CZ=2.9;window.CY=.6;it.k.shoulders[1].rotation.x=1.6;it.k.elbows[1].rotation.x=.5;it.k.shoulders[1].rotation.z=.6}")]
    for n,js in S: ims.append(Image.open(io.BytesIO(base64.b64decode(await E(f"PIC({js})")))).convert('RGB'))
    o=Image.new('RGB',(420*5,840))
    for i,x in enumerate(ims): o.paste(x,(i%5*420,i//5*420))
    o.save(D+'face85_'+sys.argv[1]+'.jpg',quality=92)
run(f)
