from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    # the partner: follows round corners, up a roof gap
    await g.E("(()=>{const s=game.save;if(s.party.length<2){s.party.push(JSON.parse(JSON.stringify(s.party[0])));s.party[1].name='TAMALOO';s.party[1].look='tamaloo'}game.set('solo',false);game.loadMap('xaravgi',18,30,'up');game.placeFollower()})();0")
    print(await g.E("""(()=>{const p=game.player,o=[];o.push(JSON.stringify([game.busy,game.ui.active,game.fade,game.scene,!!game.cine,!!game.pendingIntro,p.px,p.py]));game.busy=false;game.ui.say=game.ui.choice=null;const S=(ks,t)=>{ks.forEach(k=>__input.down(k));let mn=99,mx=0,jump=0,l=null;for(let i=0;i<t*30;i++){step(1/30);const f=game.follower;const d=Math.hypot(f.px-p.px,f.py-p.py);mn=Math.min(mn,d);mx=Math.max(mx,d);if(l)jump=Math.max(jump,Math.hypot(f.px-l[0],f.py-l[1]));l=[f.px,f.py]}ks.forEach(k=>__input.up(k));o.push(p.px.toFixed(0)+','+p.py.toFixed(0)+' '+ks.join('+')+' dist '+mn.toFixed(0)+'-'+mx.toFixed(0)+' biggest step '+jump.toFixed(1))};
      S(['up'],1);S(['up','left'],.6);S(['up','run'],1);S(['right','run'],1);S(['down','right'],1);return o.join('\\n')})()"""))
    print('chase/brawl',await g.E("(async()=>{void game.startBattle([['thug',5]]);for(let i=0;i<30;i++){step(.1);await new Promise(r=>setTimeout(r,0))}return game.scene+' '+(game.brawl?game.brawl.bodies.map(b=>b.x.toFixed(0)+','+b.y.toFixed(0)).join(' '):'')+' p '+game.player.px.toFixed(0)+','+game.player.py.toFixed(0)})()"))
run(f)
