# the talk camera: between two phrases of the same scene it stays down with them (talkK never drops), and it leaves when the talk is over
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,16)
    r=await E("""(async()=>{const e=game.world.ents.filter(e=>e.def&&e.def.name&&!e.hidden&&e.look).sort((a,b)=>Math.hypot(a.px-game.player.px,a.py-game.player.py)-Math.hypot(b.px-game.player.px,b.py-game.player.py))[0];
      e.px=game.player.px+20;e.py=game.player.py;e.moving=false;e.busy=true;const n=e.def.name,K=[];const fr=async k=>{for(let i=0;i<k;i++){game.lastTime=performance.now()-50;game.frame(performance.now());__input.endFrame&&0;K.push([+game.r3d.talkK.toFixed(2),game.ui.active?1:0]);await new Promise(r=>setTimeout(r,0))}};
      let end=false;void game.runScript(async()=>{await game.say('Listen to me.',n);await game.wait(.5);await game.say('Nobody goes in the cave. Nobody.',n);await game.say('(He looks at the mountain.)');await game.wait(.9);await game.say('Go in the cave.',n)}).then(()=>end=true);
      await fr(26);const top=Math.max(...K.map(k=>k[0]));let min=9,gaps=0,seen=false;const M=K.length;
      for(let i=0;i<240&&!end;i++){if(game.ui.say&&i%8==7){__input.down('a');await fr(1);__input.up('a')}else await fr(1);const q=K[K.length-1];if(!end){min=Math.min(min,q[0]);if(!q[1])gaps++}}
      await fr(40);return JSON.stringify({who:n,top,min,gaps,end,after:K[K.length-1][0],n:K.length})})()"""); P(r)
    import json; q=json.loads(r); P('ALL OK' if q['top']>.8 and q['min']>.8 and q['gaps']>5 and q['end'] and q['after']<.05 else 'FAIL')
run(f,gfx='cur')
