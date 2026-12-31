from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    print('clock',await g.E("(()=>{const a=game.save.time;step(10);return game.save.time-a})()"))
    # forest openness
    print(await g.E("""(()=>{game.loadMap('forest',23,36,'up');const w=game.world;let o=[],free=0,all=0;for(let y=0;y<38;y++){let s='';for(let x=0;x<w.w;x++){const i=y*w.w+x;const ob=w.def.objs.find(q=>q.x===x&&q.y===y&&['amanita','wildhive'].includes(q.t));s+=ob?(ob.t==='amanita'?'A':'H'):w.solid[i]?'#':'.';all++;if(!w.solid[i])free++}o.push(s)}return o.join('\\n')+'\\nfree '+(100*free/all).toFixed(0)+'%'})()"""))
    # farm a trip
    print(await g.E("""(async()=>{game.set('forestDone');game.save.bag={amanita:1};game.loadMap('avenue',22,18,'down');void game.runScript(()=>__other.enter(game,'moon'));for(let i=0;i<60;i++){step(.1);await new Promise(r=>setTimeout(r,0))}const n=()=>game.world.def.objs.filter(o=>o.t==='glassnode'&&!o.gone);const a=n().length;const p=game.player;let k=0;
      for(let q=0;q<5;q++){const o=n()[0];p.px=o.x*16-13;p.py=o.y*16;p.x=o.x-1;p.y=o.y;p.dir='right';p.faceA=0;p.faceDir='right';for(let h=0;h<3;h++){tap(h%2?'x':'a',.05);for(let i=0;i<6;i++){step(.1);await new Promise(r=>setTimeout(r,0))}}k++}
      return ['nodes',a,'left',n().length,JSON.stringify(game.save.bag),JSON.stringify(game.flag('trip')),game.scene].join(' ')})()"""))
    await g.E("(()=>{const o=game.world.def.objs.find(o=>o.t==='glassnode'&&!o.gone);const p=game.player;p.px=o.x*16-15;p.py=o.y*16+6;p.x=o.x-1;p.y=o.y})();step(.3);0"); await g.shot('s1',hud=True)
    print(await g.E("""(async()=>{for(let i=0;i<950&&game.flag('trip');i++){step(.1);if(i%5==0)await new Promise(r=>setTimeout(r,0))}for(let i=0;i<30;i++){step(.1);await new Promise(r=>setTimeout(r,0))}return game.save.map+' '+JSON.stringify(game.save.bag)})()"""))
    await g.go('forest',23,20,12,dist=30,js=C); await g.E("step(.5);0"); await g.shot('s2'); await g.go('forest',18,24,12,js=C); await g.E("step(.5);0"); await g.shot('s3')
run(f)
