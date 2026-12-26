from mt_h import *
import sys
async def f(g):
    await setup(g)
    await g.E("""window.SIM=(id,sec,px,py,setup)=>{game.loadMap(id,px,py,'down');const w=game.world,t=w.traffic;game.player.hidden=true;for(const c of w.cars)c.dist=0;let red=0,over=0,maxStop=0,mw='',off=0,rounds=0,ut=0,revs=0;if(setup)setup(w,t);const old=t.constructor.onRound;t.constructor.onRound=()=>rounds++;const LG={};
      for(let k=0;k<sec*30;k++){const b=t.cars().map(c=>[c,c.x+c.w/2,c.y+c.h/2,!!c.turn,c.turn&&c.turn.len]);const ins=new Map(t.junctions.map(j=>[j,new Set(j.in)]));t.step(1/30,game.player,null,false);
       for(const [c,x,y,tu] of b){const d=Math.hypot(c.x+c.w/2-x,c.y+c.h/2-y);if(d<20)c.dist+=d;if(c.stopT>maxStop){maxStop=c.stopT;mw=c.id+c.dir+' '+c.why+' @'+(c.x/16).toFixed(1)+','+(c.y/16).toFixed(1)}if(!tu&&c.turn&&!t.junctions.includes(c.turn.j))ut++;if(c.backing)revs++;
         const tx=Math.floor((c.x+c.w/2)/16),ty=Math.floor((c.y+c.h/2)/16);if(tx>=0&&ty>=0&&tx<w.w&&ty<w.h&&w.tile(tx,ty)!=='r'){off++;LG['off '+c.id+c.dir+' '+tx+','+ty]=1}}
       for(const j of t.junctions)for(const c of j.in)if(!ins.get(j).has(c)&&!c.police){const h=c.dir==='left'||c.dir==='right';if(t.light(j,h?'h':'v')==='r'&&t.dist(c,j.rect)>2)red++}
       const cs=t.cars();for(let a=0;a<cs.length;a++)for(let b2=a+1;b2<cs.length;b2++){const p=cs[a],q=cs[b2];if(!p.turn&&!q.turn&&p.x<q.x+q.w-1&&q.x<p.x+p.w-1&&p.y<q.y+q.h-1&&q.y<p.y+p.h-1){over++;}}
      }t.constructor.onRound=old;const ds=w.cars.filter(c=>!c.police).map(c=>Math.round(c.dist/sec*10)/10);return id+' J'+t.junctions.length+' avg px/s '+ds.join(',')+' | red '+red+' overlap '+over+' offroad '+off+' rounds '+rounds+' uturns '+ut+' rev '+(revs/30).toFixed(1)+'s maxstop '+maxStop.toFixed(1)+' '+mw+' '+Object.keys(LG).slice(0,5).join(';')};0""")
    for m,x,y in [('xaravgi',22,20),('avenue',20,18),('paliatzi',10,12),('lantern',6,5),('stadium',10,15),('rustworks',25,20),('canal',5,13),('harbor',30,15),('panorama',30,20),('kormazSt',15,6),('petarSt',5,12),('hollow',20,5),('forest',20,20)]:
        P(await g.E(f"SIM('{m}',300,{x},{y})"))
    P('--- someone stands in the lane'); 
    for m,x,y in [('xaravgi',9,20),('xaravgi',36,26),('xaravgi',20,7),('avenue',30,14),('kormazSt',10,5),('petarSt',10,7),('hollow',30,10)]:
        P(await g.E(f"SIM('{m}',90,{x},{y},()=>{{at({x},{y},'down');game.player.hidden=false}})"))
    P('--- car parked across the whole road')
    for m,x,y,an in [('xaravgi',10.5,20,0),('petarSt',10,8.5,1.57),('avenue',30,12,1.57)]:
        P(await g.E(f"SIM('{m}',120,2,2,(w)=>{{const v=w.vehicles.find(v=>v.kind==='car');if(v){{v.x={x}*16;v.y={y}*16;v.ang={an};v.stolen=true;const q=w.vehicles.find(z=>z!==v&&z.kind==='car');if(q){{q.x={x}*16+({an}?0:20);q.y={y}*16+({an}?20:0);q.ang={an}}}}}}})"))
run(f)
