from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0")
    await g.go('xaravgi',19,20,13); await g.shot('_w',3)
    P(await E("""(()=>{const r=game.r3d,out={};let n=0,m=0,c=0,vis=0;const fr=new (Object.getPrototypeOf(r.cam).constructor===Object?Object:Object)();
      for(const [k,it] of r.insts){let a=0,b=0;it.k.root.traverse(o=>{if(o.isMesh&&o.visible){a++;if(o.castShadow)b++}});n++;m+=a;c+=b;out[k.id||'?']=a}
      let v=0,vm=0;for(const x of r.vinsts.values()){v++;x.g.traverse(o=>{if(o.isMesh)vm++})}
      let hid=0;for(const [k,it] of r.insts){if(!it.k.root.visible||!it.k.root.parent)hid++}
      return JSON.stringify({people:n,meshes:m,casting:c,hidden:hid,vehicles:v,vm,sample:Object.values(out).slice(0,12),w:r.canvas.width+'x'+r.canvas.height,ext:r.extents(r.dist),dist:r.dist,target:r.target})})()"""))
    P(await E("""(()=>{const r=game.r3d,it=[...r.insts.values()][0],L=[];it.k.root.traverse(o=>{if(o.isMesh){o.geometry.computeBoundingSphere();L.push([o.parent.name||o.parent.type,o.geometry.type.slice(0,10),+(o.geometry.boundingSphere.radius).toFixed(3),o.castShadow?1:0,o.material.color.getHexString()].join(':'))}});return L.join(' ')})()"""))
    # what one frame costs
    P(await E("""(()=>{const R=game.r3d.renderer,I=R.info;const o=[];const ren=R.render.bind(R);R.render=function(s,c){const a=I.render.calls;I.autoReset=false;const t=performance.now();ren(s,c);o.push([s.children.length>3?'SCENE':'quad',c.type.slice(0,6),I.render.calls-a,s.overrideMaterial?'override':'',Math.round(performance.now()-t)].join(' '))};game.lastTime=performance.now()-33;game.frame(performance.now());R.render=ren;I.autoReset=true;return o.join(' | ')})()"""))
run(f)
