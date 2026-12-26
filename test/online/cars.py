# a parked car in a traffic car's lane: it should back up, then pull out round it while rolling
from h import *
async def f(g):
    await g.go('xaravgi',22,24,13,js="game.busy=true;")
    await g.E("window.W8=()=>new Promise(r=>setTimeout(r,0));step(2);0")
    r=await g.E("""(async()=>{const w=game.world,t=w.traffic,cs=t.cars().filter(c=>!c.police&&!c.turn&&(c.v||0)>5&&(c.dir==='left'||c.dir==='right'));if(!cs.length)return 'no car';const c=cs[0];
      const f=c.dir==='right'?1:-1,x=c.x+(f>0?c.w+40:-40-34);const v=w.vehicles.find(q=>q.kind==='car');if(!v)return 'no parked';const old=[v.x,v.y,v.ang];v.x=x+17;v.y=c.y+c.h/2;v.ang=0;v.speed=0;
      const L=[];let lastRev=0;for(let i=0;i<360;i++){step(1/30);await W8();if(i%3==0)L.push([Math.round(c.x),Math.round(c.y),c.backing?1:0,+(c.ang||0).toFixed(2),Math.round(c.v||0),c.why||''].join(','))}
      v.x=old[0];v.y=old[1];v.ang=old[2];return c.dir+' lane '+c.lane+'\\n'+L.join('\\n')})()""")
    print(r)
run(f)
