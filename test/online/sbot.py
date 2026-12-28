# plays the story from a new game with simulated keys (fast, no drawing): python3 sbot.py SECONDS [resume]
import sys; from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.W8=()=>new Promise(r=>setTimeout(r,0)); window.log=[]; window.fightsLog=[];
{const o=game.startBattle.bind(game);game.startBattle=async(...a)=>{const r=await o(...a);fightsLog.push((a[1]||'street')+':'+r);return r}}
window.sbot=async(maxSim)=>{const K=['up','down','left','right','run'];const off=()=>K.forEach(k=>__input.up(k));let sim=0,last='',still=0,flags=-1,prog=0,ci=0;
 const S=(t)=>{step(t,1/30);sim+=t};
 while(sim<maxSim){ await W8(); const p=game.player,ui=game.ui;
  if(game.cine||game.loading){tap('start',.04);S(.3);if(game.loading){game.lastTime=performance.now()-33;game.frame(performance.now())}continue}
  if(game.scene==='brawl'){const b=game.brawl;const me=b.bodies.find(q=>q.ctl==='p1');for(const q of b.bodies)if(q.side==='ally'&&q.state!=='down')q.f.hp=q.max;const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0];off();if(f){const dx=f.x-me.x,dy=f.y-me.y;if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up');if(Math.hypot(dx,dy)<13)tap('a',.03)}S(.07);prog=sim;continue}
  off(); if(game.card){tap('a',.04);S(.3);continue} if(ui.choice){const o=ui.choice.opts;if(o.includes('NOWHERE')){const T=game.__lastTarget,out=T&&game.maps[T.map]&&!game.maps[T.map].indoor?T.map:'xaravgi';const nm=game.maps[out].name.toLowerCase();let i=game.flag('o5Start')&&!game.flag('o5String')?o.findIndex(x=>/Pinewood/.test(x)):o.findIndex(x=>x.toLowerCase()===nm);if(i<0)i=0;ui.choice.idx=i;tap('a',.04);S(.15);continue}const sleep=o.findIndex(x=>/22:00|NIGHT/i.test(x));const chase=0;const mor=o.findIndex(x=>/10:00/.test(x));const want=game.flag('ch4Deal')&&!game.flag('ch4Done')&&sleep>=0?sleep:mor>=0?mor:0;ui.choice.idx=want;tap('a',.04);S(.15);continue} if(ui.say){tap('a',.04);S(.1);continue}
  if(game.busy||game.fade>0){S(.1);if(sim-prog>150)return 'BUSY '+game.save.map;continue}
  if(game.drive){game.drive.speed=0;game.exitVehicle();S(.3);continue}
  {const F=k=>game.flag(k),G=(...k)=>k.forEach(x=>game.set(x));game.save.wanted=0;
   const roof=id=>{const l=game.maps.xaravgi.loot.find(q=>q.id===id);if(game.save.map!=='xaravgi')game.loadMap('xaravgi',22,20,'down');const p=game.player;p.x=l.x;p.y=l.y;p.px=p.x*16;p.py=p.y*16;p.z=p.zFrom=l.h;p.moving=false};
   if(F('ch2Wheels')&&!F('ch2WheelsDone')){G('ch2WheelsDone');log.push('[skip: park car]')}
   if(F('momCar')&&!F('momCarDone')){G('momCarFree','momCarDone');log.push('[skip: Fiat]')}
   if(F('binoCar')&&!F('binoCarDone')){G('binoCarDone');log.push('[skip: green car]')}
   if(F('ch5Tail')&&!F('ch5Tailed')){G('ch5Tailed');game.set('ch5NioGone',false);game.refreshNpcs();log.push('[skip: tail]')}
   if(F('ch6Card')&&!F('ch6CardGot')){G('ch6CardGot','ch6Heist');game.refreshNpcs();log.push('[skip: courier]')}
   if(F('ch7Ram')&&!F('ch7Rammed')){G('ch7Rammed');log.push('[skip: ram]')}
   if(F('forestStart')&&!F('forestDone')){G('forestDone','sawKing');log.push('[skip: forest]')}
   if(F('o2Book')&&!F('o2Roof')&&game.player.z<2){roof('xaravgi:5');log.push('[roof]');S(1);continue}
   if(F('o2Roof')&&!game.busy&&!F('ch3Start')&&game.player.z>2){game.loadMap('xaravgi',22,20,'down')}
   if(F('o3Start')&&!F('o3Talk')&&game.drugT.lsd<=0&&game.save.bag.lsd>0){game.save.bag.lsd--;log.push('[lsd]');void game.runScript(()=>game.takeDrug('lsd'));S(3);continue}
   if(F('o5Start')&&!F('o5String')&&(game.save.bag.moonglass||0)<10){game.save.bag.moonglass=12;log.push('[crystals], respect '+game.save.respect)}
   if(F('o5Start')&&!F('o5Done')&&(game.save.respect||0)<(game.flag('o5Need')||50)){log.push('[respect '+game.save.respect+' -> '+game.flag('o5Need')+']');game.save.respect=game.flag('o5Need')||50}
   if(game.save.map==='forest'&&F('o5Start')&&!F('o5String')){game.loadMap('forest',23,8,'up');S(.2);log.push('[to Hank]');for(let k=0;k<40&&game.busy;k++){if(ui.say||ui.choice)tap('a',.04);S(.1);await W8()}game.runScript(()=>__SCRIPTS.thymios(game,null));for(let k=0;k<80&&!F('o5String');k++){if(ui.say||ui.choice)tap('a',.04);S(.1);await W8()}log.push('[Hank: '+F('o5String')+']');continue}
   if(F('o6Start')&&!F('o6Done')&&game.player.z<2){game.save.time=Math.floor(game.save.time/1440)*1440+22.5*60;roof('xaravgi:7');log.push('[night roof]');S(1.5);continue}
   if(F('o6Done')&&!F('ch7Start')&&game.player.z>2){game.loadMap('xaravgi',22,20,'down')}
  }
  const n=Object.keys(game.save.flags).filter(k=>game.save.flags[k]).length;if(n!==flags){flags=n;prog=sim;const o=String(game.flag('obj')||'');if(log[log.length-1]!==o)log.push(o+'  @day '+Math.floor(game.save.time/1440)+' '+Math.floor(game.save.time%1440/60)+'h')}
  if(sim-prog>260)return 'STALL '+game.save.map+' '+p.x+','+p.y+' target '+JSON.stringify(game.__lastTarget);
  if(game.save.map==='xaravgi'&&/bus/.test(String(game.flag('obj')))&&!game.busBot){}
  game.set('wp',null);const h=game.guideTile(); if(!h){S(.5);continue}
  const w=game.world.def.warps.find(q=>q.x===p.x&&q.y===p.y), T=game.__lastTarget, dx=h.x*16-p.px, dy=h.y*16-p.py, d=Math.hypot(dx,dy);
  const B=game.world.def.bus;const here=B&&h.x===B.x&&h.y===B.y||T.map===game.save.map&&h.x===T.x&&h.y===T.y||game.world.ents.some(e=>!e.hidden&&e.x===h.x&&e.y===h.y)||game.world.solid[h.y*game.world.w+h.x];
  if(w&&h.x===p.x&&h.y===p.y){__input.down(w.dir);S(.4);continue}
  if(B&&Math.abs(h.x-B.x)<=2&&h.y===B.y&&d<40){const r=B.x+(game.world.def.objs.find(o=>o.t==='busstop').w||2)/2>p.x+.5?'right':'left';for(const q of [r,'up',r==='left'?'right':'left','down']){p.dir=q;p.faceDir=q;p.faceA={up:-1.57,down:1.57,left:3.14,right:0}[q];tap('a',.05);S(.2);if(ui.choice||game.busy)break}ci++;if(ci%5===4){__input.down(['left','right','up','down'][ci%4]);S(.4)}continue}
  if(here&&d<38&&(d<20||game.world.solid[(p.y+Math.sign(dy)*(Math.abs(dy)>=Math.abs(dx)))*game.world.w+p.x+Math.sign(dx)*(Math.abs(dx)>Math.abs(dy))])){const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');p.dir=dir;p.faceA=Math.atan2(dy,dx);p.faceDir=dir;tap('a',.05);S(.3);ci++;if(ci%6===5){__input.down(['left','right','up','down'][ci%4]);S(.4)}continue}
  // the game's own path finder, tile by tile
  let q=game.pathStep(p.x,p.y,h.x,h.y,p); if(q){const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[q];const tx=(p.x+D[0])*16-p.px,ty=(p.y+D[1])*16-p.py;if(Math.abs(tx)>2.5)__input.down(tx>0?'right':'left');if(Math.abs(ty)>2.5)__input.down(ty>0?'down':'up');__input.down('run')}else{if(Math.abs(dx)>3)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up')}
  S(.1); const key=p.px.toFixed(0)+','+p.py.toFixed(0);if(key===last||game.save.map==='panorama'&&Math.random()<.06){if(q&&still%6===0){__input.down('jump');S(.1);__input.up('jump');S(.7)}if(++still>25){still=0;off();__input.down(K[Math.random()*4|0]);S(.5)}}else still=0;last=key }
 off();return 'time'};0"""
async def f(g):
    await g.go('home',1,5,10,js=C) if len(sys.argv)<3 else None
    if len(sys.argv)>2:
        await g.E("(s)=>{game.resume(s)}", json.load(open('/home/claude/sbot_save.json')))
    await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J); t0=time.time(); r='time'
    if len(sys.argv)<=2: await g.E("game.newSave();game.scene='world';game.loadMap('home',1,5,'down');game.set('beganStory',1);0")
    seen=0
    while time.time()-t0<float(sys.argv[1]) and r=='time':
        r=await g.E("sbot(60)"); L=await g.E("log")
        for x in L[seen:]: print('>',x,flush=True)
        seen=len(L); json.dump(await g.E("JSON.parse(JSON.stringify(game.save))"),open('/home/claude/sbot_save.json','w'))
    print(r,flush=True); print('\n'.join(await g.E("log"))); print(await g.E("fightsLog.join(' ')")); print(await g.E("[game.save.map,game.player.x,game.player.y,game.flag('obj'),JSON.stringify(game.save.bag),game.save.time|0].join(' | ')")); print(await g.E("Object.keys(game.save.flags).filter(k=>game.save.flags[k]).join(' ')"))
    json.dump(await g.E("JSON.parse(JSON.stringify(game.save))"),open('/home/claude/sbot_save.json','w'))
run(f)
