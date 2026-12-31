from ck_h import *
async def f(g):
    E=g.E; await setup(g); await E(ADV); await E("window.__noTips=1;window.__S0=window.__SCRIPTS||null;0")
    r=await E("""(async()=>{const G=game,out=[];G.enteredO=G.entered;G.entered=async()=>{};G.r3d.renderO=1;const seen=new Set();
      const C=__near.city(G.maps).l;
      for(const [m] of C)for(const d of ['left','right','up','down']){const by={};for(const q of G.maps[m].warps)if(q.seam&&q.dir===d)(by[q.to]=by[q.to]||[]).push(q);
        for(const to in by){const w=by[to];const q=w[Math.floor(w.length/2)],B={left:[1,0],right:[-1,0],up:[0,1],down:[0,-1]}[d];
          for(const how of ['walk','car']){
            G.busy=false;G.cine=null;G.ui.say=null;G.drive=null;G.wanted=0;G.save.wanted=0;const n=how==='car'&&G.maps[m].ground[q.y+B[1]*5]?.[q.x+B[0]*5]==='r'?5:3;G.loadMap(m,q.x+B[0]*n,q.y+B[1]*n,d);G.busy=false;G.world.cars.length=0;for(const k of G.near)k.w.cars.length=0;
            if(how==='car'){const v=__near.newVehicle({kind:'car',x:G.player.px+8,y:G.player.py+8,ang:{right:0,down:Math.PI/2,left:Math.PI,up:-Math.PI/2}[d],color:'#30a060'});G.world.vehicles=G.world.vehicles.filter(o=>Math.hypot(o.x-v.x,o.y-v.y)>60);G.world.vehicles.push(v);G.drive=v;G.player.hidden=true}
            const k=d;__input.down(k);let sw=-1;for(let i=0;i<150&&sw<0;i++){step(1/60);if(G.save.map!==m)sw=i}for(let i=0;i<20;i++)step(1/60);__input.up(k);await W8();
            out.push((sw<0?'STUCK ':'ok ')+how+' '+m+' '+d+' '+to+(sw<0?' at '+G.player.x+','+G.player.y+' px '+G.player.px.toFixed(0)+','+G.player.py.toFixed(0)+' say '+!!(G.ui.say)+' veh '+(G.drive?JSON.stringify([G.drive.x|0,G.drive.y|0,G.drive.speed|0]):''):(G.save.map!==to?' WRONG '+G.save.map:'')+(how==='car'&&(!G.drive||!G.world.vehicles.includes(G.drive))?' LOSTCAR':'')))}}}
      return out.join('\\n')})()""")
    print(r); print('ERR',g.errs[:5])
import mt_h
run(f)
