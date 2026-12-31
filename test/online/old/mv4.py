from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    # hedge: walk+jump = onto it, run+jump = over it; bench; down again
    print(await g.E("""(()=>{const p=game.player,o=[];const w=game.world;w.ents.forEach(e=>e.hidden=true);const T=(n,x,y,ks,run)=>{p.z=p.zFrom=0;p.moving=false;p.jumpT=0;p.px=x;p.py=y;p.x=Math.round(x/16);p.y=Math.round(y/16);ks.forEach(k=>__input.down(k));if(run)__input.down('run');step(.12,1/60);tap('jump',.05);let mx=0;for(let i=0;i<24;i++){step(1/60,1/60);const j=p.jumpT>0?1-p.jumpT/p.jumpDur:0;mx=Math.max(mx,(p.zFrom+(p.z-p.zFrom)*Math.min(1,p.t))+4*p.jumpH*j*(1-j))}ks.forEach(k=>__input.up(k));__input.up('run');step(.6);o.push(n+' '+x+','+y+' -> '+p.px.toFixed(0)+','+p.py.toFixed(0)+' z'+p.z+' top '+mx.toFixed(2))};
      T('hedge walk',12*16-6,27*16,['right']);T('hedge run',11*16,27*16,['right'],true);T('bench',15.5*16,31*16-2,['up']);T('plain',18*16,27*16,['down']);T('plain run diag',17*16,29*16,['up','right'],true);T('fence run',15*16,33*16-4,['up'],true);return o.join('\\n')})()"""))
    # the partner: follows round corners, up a roof gap
    await g.E("(()=>{const s=game.save;if(s.party.length<2){s.party.push(JSON.parse(JSON.stringify(s.party[0])));s.party[1].name='TAMALOO';s.party[1].look='tamaloo'}game.set('solo',false);game.loadMap('xaravgi',18,30,'up');game.placeFollower()})();0")
    print(await g.E("""(()=>{const p=game.player,o=[];const S=(ks,t)=>{ks.forEach(k=>__input.down(k));let mn=99,mx=0,jump=0,l=null;for(let i=0;i<t*30;i++){step(1/30);const f=game.follower;const d=Math.hypot(f.px-p.px,f.py-p.py);mn=Math.min(mn,d);mx=Math.max(mx,d);if(l)jump=Math.max(jump,Math.hypot(f.px-l[0],f.py-l[1]));l=[f.px,f.py]}ks.forEach(k=>__input.up(k));o.push(ks.join('+')+' dist '+mn.toFixed(0)+'-'+mx.toFixed(0)+' biggest step '+jump.toFixed(1))};
      S(['up'],1);S(['up','left'],.6);S(['up','run'],1);S(['right','run'],1);S(['down','right'],1);return o.join('\\n')})()"""))
    print('chase/brawl',await g.E("(async()=>{void game.startBattle([['thug',5]]);for(let i=0;i<30;i++){step(.1);await new Promise(r=>setTimeout(r,0))}return game.scene+' '+(game.brawl?game.brawl.bodies.map(b=>b.x.toFixed(0)+','+b.y.toFixed(0)).join(' '):'')+' p '+game.player.px.toFixed(0)+','+game.player.py.toFixed(0)})()"))
run(f)
