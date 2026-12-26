window.W8=()=>new Promise(r=>setTimeout(r,0)); window.log=[]; window.fightsLog=[];
{const o=game.startBattle.bind(game);game.startBattle=async(...a)=>{const r=await o(...a);fightsLog.push((a[1]||'street')+':'+r);return r}}
window.sbot=async(maxSim)=>{const K=['up','down','left','right','run'];const off=()=>K.forEach(k=>__input.up(k));let sim=0,last='',still=0,flags=-1,prog=0,ci=0;
 const S=(t)=>{sim+=t;waitT+=t};let waitT=0;
 while(sim<maxSim){ if(waitT>0){await new Promise(r=>setTimeout(r,waitT*1000));waitT=0}else await W8(); if(window.botStop)break; const p=game.player,ui=game.ui;
  if(game.cine||game.loading){tap('start',.04);S(.3);continue}
  if(game.scene==='brawl'){const b=game.brawl;const me=b.bodies.find(q=>q.ctl==='p1');for(const q of b.bodies)if(q.side==='ally'&&q.state!=='down')q.f.hp=q.max;const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0];off();if(f){const dx=f.x-me.x,dy=f.y-me.y;if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up');if(Math.hypot(dx,dy)<13)tap('a',.03)}S(.07);prog=sim;continue}
  off(); if(ui.choice){const o=ui.choice.opts;if(o.includes('NOWHERE')){const T=game.__lastTarget,out=T&&game.maps[T.map]&&!game.maps[T.map].indoor?T.map:'xaravgi';const nm=game.maps[out].name.toLowerCase();let i=game.flag('o5Start')&&!game.flag('o5String')?o.findIndex(x=>/Pinewood/.test(x)):o.findIndex(x=>x.toLowerCase()===nm);if(i<0)i=0;ui.choice.idx=i;tap('a',.04);S(.15);continue}const sleep=o.findIndex(x=>/22:00|NIGHT/i.test(x));const chase=0;const mor=o.findIndex(x=>/10:00/.test(x));const want=game.flag('ch4Deal')&&!game.flag('ch4Done')&&sleep>=0?sleep:mor>=0?mor:0;ui.choice.idx=want;tap('a',.04);S(.15);continue} if(ui.say){tap('a',.04);S(.1);continue}
  if(game.busy||game.fade>0){S(.1);if(sim-prog>150)return 'BUSY '+game.save.map;continue}
  if(game.drive){game.drive.speed=0;game.exitVehicle();S(.3);continue}
  {const F=k=>game.flag(k),G=(...k)=>k.forEach(x=>game.set(x));game.save.wanted=0;
   const go=async(m,x,y,d)=>{await game.runScript(()=>game.warp(m,x,y,d),'story');const t0=performance.now();while((game.save.map!==m||game.busy||game.fade>0)&&performance.now()-t0<9000)await new Promise(r=>setTimeout(r,100))};
   const roof=async id=>{const l=game.maps.xaravgi.loot.find(q=>q.id===id);if(game.save.map!=='xaravgi')await go('xaravgi',22,20,'down');const p=game.player;p.x=l.x;p.y=l.y;p.px=p.x*16;p.py=p.y*16;p.z=p.zFrom=l.h;p.moving=false};
   if(F('ch2Wheels')&&!F('ch2WheelsDone')){G('ch2WheelsDone');log.push('[skip: park car]')}
   if(F('momCar')&&!F('momCarDone')){G('momCarFree','momCarDone');log.push('[skip: Fiat]')}
   if(F('binoCar')&&!F('binoCarDone')){G('binoCarDone');log.push('[skip: green car]')}
   if(F('ch5Tail')&&!F('ch5Tailed')){G('ch5Tailed');game.set('ch5NioGone',false);game.refreshNpcs();log.push('[skip: tail]')}
   if(F('ch6Card')&&!F('ch6CardGot')){G('ch6CardGot','ch6Heist');game.refreshNpcs();log.push('[skip: courier]')}
   if(F('ch7Ram')&&!F('ch7Rammed')){G('ch7Rammed');log.push('[skip: ram]')}
   if(F('forestStart')&&!F('forestDone')){G('forestDone','sawKing');log.push('[skip: forest]')}
   if(F('o2Book')&&!F('o2Roof')&&game.player.z<2){await roof('xaravgi:5');log.push('[roof]');S(1);continue}
   if(F('o2Roof')&&!game.busy&&!F('ch3Start')&&game.player.z>2){await go('xaravgi',22,20,'down')}
   if(F('o3Start')&&!F('o3Talk')&&game.drugT.lsd<=0&&game.save.bag.lsd>0){game.save.bag.lsd--;log.push('[lsd]');void game.runScript(()=>game.takeDrug('lsd'));S(3);continue}
   if(F('o5Start')&&!F('o5String')&&(game.save.bag.moonglass||0)<10){game.save.bag.moonglass=12;log.push('[crystals], respect '+game.save.respect)}
   if(game.save.map==='forest'&&F('o5Start')&&!F('o5String')){await go('forest',23,8,'up');log.push('[to Hank]');await (async()=>{void game.runScript(()=>__SCRIPTS.thymios(game,null))})();S(.1);continue}
   if(F('o5String')&&!F('o5Done')&&(game.save.respect||0)<50&&!game.coop.host){game.save.respect=51;log.push('[respect: only the guest]')}
   if(F('o6Start')&&!F('o6Done')&&game.player.z<2){game.save.time=(Math.floor(game.save.time/1440)+(game.save.time%1440>22.5*60?1:0))*1440+22.5*60;await roof('xaravgi:7');log.push('[night roof]');S(1.5);continue}
   if(F('o6Done')&&!F('ch7Start')&&game.player.z>2){await go('xaravgi',22,20,'down')}
  }
  const n=Object.keys(game.save.flags).filter(k=>game.save.flags[k]).length;if(n!==flags){flags=n;prog=sim;const o=String(game.flag('obj')||'');if(log[log.length-1]!==o)log.push(o)}
  if(sim-prog>260)return 'STALL '+game.save.map+' '+p.x+','+p.y+' target '+JSON.stringify(game.__lastTarget);
  if(game.save.map==='xaravgi'&&/bus/.test(String(game.flag('obj')))&&!game.busBot){}
  game.set('wp',null);const h=game.guideTile(); if(!h){S(.5);continue}
  const w=game.world.def.warps.find(q=>q.x===p.x&&q.y===p.y), T=game.__lastTarget, dx=h.x*16-p.px, dy=h.y*16-p.py, d=Math.hypot(dx,dy);
  const B=game.world.def.bus;const here=B&&h.x===B.x&&h.y===B.y||T.map===game.save.map&&h.x===T.x&&h.y===T.y||game.world.ents.some(e=>!e.hidden&&e.x===h.x&&e.y===h.y)||game.world.solid[h.y*game.world.w+h.x];
  if(w&&h.x===p.x&&h.y===p.y){__input.down(w.dir);S(.4);continue}
  let hx=h.x,hy=h.y;
  if(B&&Math.abs(h.x-B.x)<=2&&h.y===B.y&&d<60&&ci%14>=5){let q=null;for(const [ax,ay,q2] of [[B.x,B.y+1,'up'],[B.x+1,B.y+1,'up'],[B.x,B.y-1,'down'],[B.x-1,B.y,'right'],[B.x+2,B.y,'left']])if(!game.world.solid[ay*game.world.w+ax]&&(!q||0)){q=[ax,ay,q2]}
    if(q){if(p.x===q[0]&&p.y===q[1]&&!p.moving){p.dir=p.faceDir=q[2];p.faceA={up:-1.57,down:1.57,left:3.14,right:0}[q[2]];tap('a',.06);S(.4);ci++;continue}hx=q[0];hy=q[1]}}
  else if(B&&Math.abs(h.x-B.x)<=2&&h.y===B.y&&d<40){const r=B.x+(game.world.def.objs.find(o=>o.t==='busstop').w||2)/2>p.x+.5?'right':'left';for(const q of [r,'up',r==='left'?'right':'left','down']){p.dir=q;p.faceDir=q;p.faceA={up:-1.57,down:1.57,left:3.14,right:0}[q];tap('a',.05);S(.2);if(ui.choice||game.busy)break}ci++;if(ci%5===4){__input.down(['left','right','up','down'][ci%4]);S(.4)}continue}
  if(hx===h.x&&hy===h.y&&here&&d<38&&(d<20||game.world.solid[(p.y+Math.sign(dy)*(Math.abs(dy)>=Math.abs(dx)))*game.world.w+p.x+Math.sign(dx)*(Math.abs(dx)>Math.abs(dy))])){const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');p.dir=dir;p.faceA=Math.atan2(dy,dx);p.faceDir=dir;tap('a',.05);S(.3);ci++;if(ci%6===5){__input.down(['left','right','up','down'][ci%4]);S(.4)}continue}
  // the game's own path finder, tile by tile
  let q=game.pathStep(p.x,p.y,hx,hy,p); if(q){const D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[q];const tx=(p.x+D[0])*16-p.px,ty=(p.y+D[1])*16-p.py;if(Math.abs(tx)>2.5)__input.down(tx>0?'right':'left');if(Math.abs(ty)>2.5)__input.down(ty>0?'down':'up');__input.down('run')}else{const dx=hx*16-p.px,dy=hy*16-p.py;if(Math.abs(dx)>3)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up')}
  S(.1); const key=p.px.toFixed(0)+','+p.py.toFixed(0);if(key===last){if(++still>25){still=0;off();__input.down(K[Math.random()*4|0]);S(.5)}}else still=0;last=key }
 off();return 'time'};0
// the one whose turn it isn't: helps in fights, clicks through what he gets to see, stands around
window.hbot=async()=>{const K=['up','down','left','right','run'],off=()=>K.forEach(k=>__input.up(k)),W=t=>new Promise(r=>setTimeout(r,t));while(!window.helpStop){const ui=game.ui;if(game.cine||game.loading){tap('start',.04);await W(300);continue}
 if(game.scene==='brawl'&&game.brawl){const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1'),f=me&&b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0];off();if(f){const dx=f.x-me.x,dy=f.y-me.y;if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up');if(Math.hypot(dx,dy)<15)tap('a',.03)}await W(70);continue}
 off();if(ui.choice||ui.say){if(ui.choice)ui.choice.idx=ui.choice.opts.length-1;tap('a',.04)}await W(200)}off()};0