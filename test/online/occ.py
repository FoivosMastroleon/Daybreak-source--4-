from mt_h import *
async def f(g):
    await setup(g)
    await g.go('xaravgi',5,16,14); await g.E("(()=>{const p=game.player;p.px=88-8;p.py=246-8.5;p.x=5;p.y=15;return 0})()"); await g.shot('oc1',14,False)
    P(await g.E("""(()=>{const R=game.r3d,V=R.scene.position.constructor,o=[];R.scene.updateMatrixWorld(true);const cam=R.camera||R.cam;o.push('cam '+cam.position.toArray().map(v=>v.toFixed(2)));const S=1.5/16;const it=[...R.insts.values()].find(i=>i.k&&Math.abs(i.x-88*S)<.2&&Math.abs(i.z-246.5*S)<.3);o.push('inst '+(it?it.x.toFixed(2)+','+it.z.toFixed(2)+' vis '+it.k.root.visible+' y '+it.k.root.position.y:'none'));
      const chk=(h)=>{const P=new V(88*S,h,246.5*S),d=P.clone().sub(cam.position),L=d.length();d.normalize();const hits=[];R.w3.group.traverse(m=>{if(!m.isMesh||!m.visible)return;const p=m.geometry.attributes.position,ix=m.geometry.index;if(!p||(ix?ix.count:p.count)>4e6||m.isInstancedMesh&&m.count>4000)return;const rc=window.__rc;const r=[];try{m.raycast({ray:{origin:cam.position,direction:d,intersectSphere(){return null}}},r)}catch(e){}});return hits};
      return o.join('\\n')})()"""))
    P(await g.E("Object.keys(game.r3d).join(' ')"))
run(f)
