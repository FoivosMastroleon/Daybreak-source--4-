# the two special weapons: pictures of the models and every trick, and what the tricks do. arts84.py <tag> [pics]
import sys
from strip import *
tag=sys.argv[1]; pics='pics' in sys.argv; bad=[]
def ok(n,c,d=''):
    P(('ok   ' if c else 'FAIL ')+n+' '+str(d)); 
    if not c: bad.append(n)
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,15)
    async def shot(n,js='',fr=1):
        if not pics: return
        if js: await E("(async()=>{"+js+"})()")
        await g.shot(f'a_{n}_{tag}',fr,hud=True)
    await E("""(async()=>{game.save.party[0].level=20;game.save.party[0].hp=300;const b=game.save.gearBag||(game.save.gearBag={});
      window.fight=async(w,foes,o)=>{for(let i=0;i<30&&(game.brawl||game.busy||game.ui.active);i++){if(game.brawl){for(const q of game.brawl.bodies)if(q.side==='foe'){q.f.hp=0;q.state='down';q.t=0}}if(game.ui.active)tap('a',.04);await st(.3)};game.save.party[0].gear={weapon:w};const {statOf}=__data;game.save.party[0].hp=statOf(game.save.party[0],'hp');void game.runScript(()=>game.startBattle(foes,undefined,0,[],{street:true,...(o||{})}));for(let i=0;i<50&&!game.brawl;i++)await st(.1);await st(.8);
        window.B=game.brawl;window.me=B.bodies.find(q=>q.ctl==='p1');window.F=B.bodies.filter(q=>q.side==='foe');for(const q of F){q.cd=99}};
      window.line=(d=[16,20,24])=>{F.forEach((q,i)=>{q.x=me.x+(d[i]??20);q.y=me.y+(i-1)*9;q.state='idle';q.vx=q.vy=0;q.inv=0;q.cd=99;q.tripT=q.hazeT=q.stopT=0});me.dir='right';me.ang=0;me.state='idle';me.artCd=[0,0];me.lock=null}})()""")
    # street: on his back
    await E("game.save.party[0].gear={weapon:'bigblunt'};game.player.dir='up';game.player.faceA=undefined;0"); await shot('back',"await st(.3)",2)
    await E("game.save.party[0].gear={weapon:'sceptre'};0"); await shot('back2',"await st(.3)",2)
    # leaves
    await E("fight('bigblunt',[['thug',18],['thug',18],['thug',18]])"); r=await E("me.weapon.name+' '+me.weapon.arts.join()"); ok('he holds the blunt','Giant Blunt leaf,smoke'==r,r)
    await shot('hold',"line();await st(.05)",2)
    r=await E("(async()=>{line();const h=F.map(q=>q.f.hp);__input.down('art1');step(.034);__input.up('art1');let n=0;for(let i=0;i<9;i++){step(.033);n=Math.max(n,B.proj.length)};await st(.5);return JSON.stringify({n,lost:F.map((q,i)=>h[i]-q.f.hp),slow:F.map(q=>q.slowT>0),cd:me.artCd})})()"); import json; q=json.loads(r); ok('leaves fly and cut',q['n']>=5 and sum(1 for v in q['lost'] if v>0)>=2 and any(q['slow']),r)
    await shot('leaves',"line();tap('art1',.04);await st(.1)")
    r=await E("(async()=>{line();me.artCd=[3,3];tap('art1',.04);await st(.2);return me.state+' '+B.proj.length})()"); ok('not before it is ready',r.startswith('idle') or r.startswith('walk'),r)
    # controller: tap and hold
    r=await E("(async()=>{line();__input.down('art');step(.1);__input.up('art');step(.05);const a=me.combo+me.state;await st(1);line();__input.down('art');step(.4);const b=me.combo+me.state;__input.up('art');await st(1);return a+' '+b})()"); ok('LT: tap the first, hold the second',r=='1cast 2cast',r)
    # smoke
    await E("fight('bigblunt',[['thug',18],['thug',18],['thug',18]])")
    r=await E("(async()=>{line([20,26,30]);const h=F.map(q=>q.f.hp);tap('art2',.04);await st(1.2);const z=B.zones.length,hz=F.filter(q=>q.hazeT>0).length;await st(3);return JSON.stringify({z,hz,lost:F.map((q,i)=>+((h[i]-q.f.hp)/q.max).toFixed(2)),gone:B.zones.length})})()"); q=json.loads(r); ok('smoke: a cloud, dizzy, HP runs out slowly',q['z']==1 and q['hz']>=2 and max(q['lost'])>.08,r)
    await E("(async()=>{await st(1)})()"); r=await E("B.zones.length"); ok('the cloud goes away',r==0,r)
    await shot('smoke1',"line([20,26,30]);tap('art2',.04);await st(.45);for(let i=0;i<7;i++){game.lastTime=performance.now()-60;game.frame(performance.now())}")
    await shot('smoke2',"for(let i=0;i<9;i++){game.lastTime=performance.now()-90;game.frame(performance.now())}")
    # blotters
    await E("fight('sceptre',[['thug',18],['thug',18],['thug',18]])")
    r=await E("(async()=>{line();F.forEach(q=>q.cd=0);tap('art1',.04);await st(.6);const t=F.filter(q=>q.tripT>0).length;F.forEach(q=>q.inv=0);me.x-=60;const h=F.map(q=>q.f.hp),mh=me.f.hp;await st(4);return JSON.stringify({t,lost:F.map((q,i)=>h[i]-q.f.hp),me:mh-me.f.hp})})()"); q=json.loads(r); ok('blotters: they go for each other',q['t']>=2 and sum(q['lost'])>0,r)
    await shot('blot',"line();tap('art1',.04);await st(.1)")
    await shot('trip',"await st(.8)",3)
    await E("fight('sceptre',[['thug',18]])"); r=await E("(async()=>{line([14]);B.trip(F[0]);await st(.5);const a=F[0].alone;await st(6.5);return a+' '+(F[0].tripT>0)})()"); ok('the last one dances, then wakes up',r=='true false',r)
    await shot('dance',"line([14]);B.trip(F[0]);await st(.4)",3)
    # kaleidoscope
    await E("fight('sceptre',[['thug',18],['thug',18],['thug',18]])")
    r=await E("(async()=>{line();const h=F.map(q=>q.f.hp);tap('art2',.04);await st(.6);return JSON.stringify({lost:F.map((q,i)=>h[i]-q.f.hp),s:F.map(q=>[q.tripT>0,q.stopT>0])})})()"); q=json.loads(r); ok('kaleidoscope: all of them',all(v>0 for v in q['lost']) and sum(1 for a in q['s'] if a[0] or a[1])>=2,r)
    await shot('bloom',"line();tap('art2',.04);await st(.28);for(let i=0;i<3;i++){game.lastTime=performance.now()-50;game.frame(performance.now())}")
    for i in range(3 if pics else 0): await shot(f'shape{i}',f"line();const n=performance.now;const t0=performance.now();performance.now=()=>t0+1900*{i+1}*1.0+600;game.frame(performance.now());",2)
    # a boss stays on his feet
    await E("fight('sceptre',[['chelo',18]])"); r=await E("(async()=>{line([18]);B.trip(F[0]);const a=F[0].tripT;await st(3.2);return a+' '+(F[0].tripT>0)+' '+F[0].state})()"); ok('bosses: shorter',r.startswith('2.5 false'),r)
    # normal swings
    await E("fight('bigblunt',[['thug',18]])"); r=await E("(async()=>{let n=0;for(let k=0;k<6;k++){line([16]);F[0].f.hp=F[0].max;tap('x',.04);await st(.6);if(F[0].f.hp<F[0].max)n++;if(game.brawl!==B)break}return n})()"); ok('it hits like a bat',r>0,r)
    # nothing without the weapon
    await E("fight('bat',[['thug',18]])"); r=await E("(async()=>{line([16]);tap('art1',.04);tap('art2',.04);await st(.3);return me.state})()"); ok('no tricks with a bat',r in('idle','walk'),r)
    P('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
run(f)
