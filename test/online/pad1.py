from mt_h import *
async def f(g):
    await setup(g)
    await g.E("""window.PB=Array(17).fill(0);window.PA=[0,0];navigator.getGamepads=()=>[{index:0,buttons:PB.map(v=>({pressed:!!v})),axes:PA,connected:true}];window.pr=async(i,s=.08)=>{PB[i]=1;await fr(s);PB[i]=0;await fr(.06)};
      window.RR=game.render;game.render=()=>{};window.fr=async(s)=>{for(let t=0;t<s;t+=1/30){game.lastTime=performance.now()-33;game.frame(performance.now());await W8()}};0""")
    await g.go('xaravgi',22,20,13); await g.E("game.set('driveTut');game.set('driveTut2');0")
    P('ctx '+await g.E("__pads?__pads.ctx():''") if await g.E("typeof __pads!=='undefined'") else 'no pads ref')
    for name,js in [('A jump',"(async()=>{at(22,20,'right');PA=[1,0];await fr(.3);await pr(0);const z=game.player.jumpT;PA=[0,0];await fr(.7);return 'jumpT '+z+' body.pad '+document.body.className})()"),
      ('X punch',"(async()=>{await pr(2);return 'punchT '+game.player.punchT})()"),
      ('stick angle',"(async()=>{at(22,20,'right');const a=[game.player.px,game.player.py];PA=[.8,.35];await fr(.5);PA=[0,0];await fr(.1);return 'moved '+(game.player.px-a[0]).toFixed(1)+','+(game.player.py-a[1]).toFixed(1)})()"),
      ('B hold',"(async()=>{at(20,20,'right');const a=game.player.px;PA=[1,0];await fr(.5);const w=game.player.px-a;at(20,20,'right');const b=game.player.px;PB[1]=1;await fr(.5);const r=game.player.px-b;PB[1]=0;PA=[0,0];await fr(.3);return 'walk '+w.toFixed(1)+' run '+r.toFixed(1)})()"),
      ('B tap',"(async()=>{at(22,20,'right');await pr(1,.06);await fr(.1);return 'roll '+game.player.rollT})()"),
      ('Start',"(async()=>{await fr(.6);await pr(9);await fr(.2);const s=game.busy+' '+!!game.ui.choice+' '+(game.ui.choice&&game.ui.choice.opts.slice(0,4).join());await pr(1);await fr(.3);return s+' -> after B busy '+game.busy})()"),
      ('Select',"(async()=>{await pr(8);await fr(.2);const s='map '+!!game.mapView;await pr(8);await fr(.3);return s+' again '+!!game.mapView+' busy '+game.busy})()"),
      ('LB',"(async()=>{await pr(4);await fr(.2);const s='inv busy '+game.busy;await pr(1);await fr(.3);return s+' after B '+game.busy})()"),
      ('Y talk',"(async()=>{const e=game.world.ents.find(e=>!e.hidden&&!e.moving&&e.def&&e.def.script&&!e.seat);near(e.id);await fr(.3);const h=(game.findAct()||{}).verb;await pr(3);await fr(.2);const s=e.id+' hint '+h+' say '+(game.ui.say&&game.ui.say.text||'').slice(0,40);await quiet(20);return s})()"),
      ('Y car',"(async()=>{const v=game.world.vehicles.find(v=>v.kind==='bike'||v.kind==='scooter');at(Math.round(v.x/16)-1,Math.round(v.y/16)-1,'right');for(const [dx,dy,d] of [[-24,0,'right'],[24,0,'left'],[0,-22,'down'],[0,22,'up']]){const p=game.player;const x=v.x+dx,y=v.y+dy;if(__walk.inside(game,x,y))continue;p.px=x-8;p.py=y-8.5;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);p.dir=d;p.faceA=undefined;break}await fr(.3);const h=(game.findAct()||{}).verb;await pr(3);await fr(.4);await quiet(15);const s='hint '+h+' drive '+!!game.drive;await pr(3);await fr(.4);await quiet(10);return s+' then out '+!game.drive})()"),
      ('fight',"(async()=>{void game.runScript(()=>game.startBattle([['thug',3]],undefined,0,[],{street:true}));await fr(.5);const me=()=>game.brawl.bodies.find(b=>b.ctl==='p1');await pr(2,.05);const s=me().state;await fr(.5);await pr(0,.05);const j=me().jumpT;await fr(.6);await pr(1,.05);const d=me().state;return 'X '+s+' A jump '+j+' B '+d})()")]:
        P(name+': '+str(await g.E(js)))
run(f)
