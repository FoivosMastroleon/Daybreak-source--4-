from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0")
    for m,x,y in (('xaravgi',22,24),('panorama',20,20),('avenue',22,12)):
        await E("game.set('seenAvenue');0"); await g.go(m,x,y,14)
        P(m+' '+await E("""(async()=>{const w=game.world,C={full:0,shape:0,decor:0,car:0,veh:0,each:0,me:0},ex={};let n=0;const add=(k,e,o)=>{C[k]++;(ex[k]=ex[k]||{})[e.id+'@'+Math.round(e.px/16)+','+Math.round(e.py/16)+(o?':'+o:'')]=1};
          for(let i=0;i<700;i++){step(1/12);if(i%25===0)await W8();if(i%2)continue;const E=w.ents.filter(e=>!e.hidden&&e.def&&!(e.sitK>0)&&!(e.z>0)&&!(e.downT>0)&&Math.abs(e.px-game.player.px)<260&&Math.abs(e.py-game.player.py)<220);
            for(const e of E){n++;const q=e,X=e.px+8+(q.ndx||0),Y=e.py+8.5+(q.ndy||0),k=Math.floor(Y/16)*w.w+Math.floor(X/16);if(w.full[k])add('full',e);for(const s of w.shapeAt[k]||[])if(X>s.x0+1&&X<s.x1-1&&Y>s.y0+1&&Y<s.y1-1)add('shape',e,s.t);
              for(const d of w.decor)if(Math.hypot(d.x-X,d.y-Y)<d.r)add('decor',e);for(const c of w.traffic.cars())if(X>c.x+1&&X<c.x+c.w-1&&Y>c.y+1&&Y<c.y+c.h-1)add('car',e);
              for(const v of w.vehicles)if(Math.hypot(v.x-X,v.y-Y)<6)add('veh',e,v.kind);for(const o of E)if(o.id<e.id&&Math.hypot(o.px-e.px,o.py-e.py)<5)add('each',e,o.id)}}
          return n+' checks '+JSON.stringify(C)+' '+Object.entries(ex).map(([k,v])=>k+': '+Object.keys(v).slice(0,6).join(' ')).join(' | ')})()"""))
run(f)
