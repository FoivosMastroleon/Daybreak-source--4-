from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('mountain',27,47,10)
    # walk there through the pathfinder's tiles with the real buttons
    r=await E("""(async()=>{const w=game.world,W=w.w,H=w.h,p=game.player,I=window.__input;const prev=new Map([['27,47',null]]),q=['27,47'];while(q.length){const k=q.shift(),[x,y]=k.split(',').map(Number);if(k==='4,5')break;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=(x+a)+','+(y+b);if(x+a<0||y+b<0||x+a>=W||y+b>=H||prev.has(n)||w.solid[(y+b)*W+x+a])continue;prev.set(n,k);q.push(n)}}
      let path=[],k='4,5';if(!prev.has(k))return 'NO PATH';while(k){path.unshift(k.split(',').map(Number));k=prev.get(k)}
      let n=0,stuck=0,i=1;const keys=['left','right','up','down'];
      while(i<path.length&&n<60*150){const [tx,ty]=path[i],dx=tx*16-p.px,dy=ty*16-p.py;if(Math.abs(dx)<4&&Math.abs(dy)<4){i++;stuck=0;continue}for(const k of keys)I.up(k);if(dx>2)I.down('right');if(dx<-2)I.down('left');if(dy>2)I.down('down');if(dy<-2)I.down('up');step(1/60);n++;if(++stuck>240)return 'STUCK '+[p.px/16,p.py/16,tx,ty]+' of '+path.length;if(game.ui.active)await W8()}
      for(const k of keys)I.up(k);for(let j=0;j<20;j++)step(1/60);return 'ARRIVED tiles='+path.length+' secs='+(n/60).toFixed(0)+' at '+p.x+','+p.y+' act='+(game.findAct?.()?.verb)})()""")
    print('walk',r,flush=True)
    await g.shot('np1',6)
    await E("(async()=>{game.player.dir='up';game.player.faceA=undefined;for(let i=0;i<20;i++)step(1/60);window.act=(game.findAct()||{}).verb;0})()"); print('act',await E("window.act"),flush=True)
    print('hint',await E("JSON.stringify({got:!!game.flag('nightGot'),bag:game.save.gearBag})"),flush=True)
    await E("(async()=>{game.interact();await W8()})()"); 
    for i in range(30):
        await E("(async()=>{for(let j=0;j<20;j++)step(1/60);await W8();tap('a');for(let j=0;j<10;j++)step(1/60);await W8()})()")
        if await E("!!game.flag('nightGot')&&!game.busy&&!game.ui.active"): break
    print('after',await E("JSON.stringify({got:!!game.flag('nightGot'),bag:game.save.gearBag,on:game.save.party[0].gear,gone:game.world.def.objs.find(o=>o.t==='nightpost').gone,act:(game.findAct()||{}).verb||null})"),flush=True)
    await g.shot('np2',10)
run(f)
