# the swings: the seat goes with whoever sits on it, and a second one takes the other seat
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); r=await E("(()=>{const m=game.maps.xaravgi.objs.find(o=>o.t==='swings');return [m.x,m.y]})()"); print('swings',r)
    for side,x in ((-1,r[0]),(1,r[0]+2)):
        await g.go('xaravgi',x,r[1]+2,14); await E(f"game.runScript(()=>{{game.lastObj=game.world.def.objs.find(o=>o.t==='swings');return __scripts.obj_swings(game)}});0") if await E("!!window.__scripts") else await E("__sit(game,game.world.def.objs.find(o=>o.t==='swings'));0")
        a=await E("""(async()=>{for(let i=0;i<300&&__seat.st!=='sit';i++){if(i<3)console.log(__seat.st,game.busy,!!game.ui.say,!!game.ui.choice,game.fade);step(1/30);if(i%10===0)await W8()} for(let i=0;i<120;i++){step(1/30);await W8()}
          const out=[];const P=[];game.r3d.scene.traverse(o=>{if(o.isGroup&&o.children.length>=10&&o.position.y>2.2&&o.position.y<2.4&&o.parent)P.push(o)});
          for(let i=0;i<40;i++){step(1/30);await W8();const s=P.filter(p=>1).map(p=>{const v=p.position.clone();p.children[p.children.length-1].getWorldPosition(v);return [v.x,v.y,v.z]});out.push([(game.player.px+8)*1.5/16,(game.player.py+9)*1.5/16,...s.map(q=>[q[0].toFixed(2),q[2].toFixed(2)].join('/'))])}
          return [__seat.side,P.length,out.filter((_,i)=>i%5===0)]})()"""); print('side',side,a[0],'groups',a[1]); 
        for q in a[2]: print('  ',[round(q[0],2),round(q[1],2)],q[2:])
        await strip(g,'sw%d'%(side+1),6,.22,6)
        await E("(async()=>{tap('a',.05);for(let i=0;i<60;i++){step(1/30);if(i%10===0)await W8()}})()")
run(f)
