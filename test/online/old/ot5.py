from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('moon',22,13,12,js=C+"game.set('trip',{kind:'moon',ret:{map:'forest',x:23,y:8,dir:'down'},left:-1,got:3,need:3,mission:true});"); await g.E("step(0.5);"+C+"0")
    P="[game.player.x,game.player.y,game.player.moving,game.ui.active,game.player.jumpT].join()"
    await g.E("__input.down('up');step(2)"); print(await g.E(P)); await g.E("tap('jump',0.07)"); print('j',await g.E(P)); await g.E("step(3);__input.up('up')"); print(await g.E(P))
    await g.E("tap('a',0.05);step(1)"); print(await g.E("JSON.stringify(game.ui.say||0).slice(0,90)")); await g.E(C+"0")
    await g.go('moon',22,8,12,js=C); await g.E("__input.down('down');step(1);tap('jump',0.07);step(3);__input.up('down')"); print('back',await g.E(P)); 
    for x,y,d in [(16,6,'right'),(27,6,'left')]:
        await g.go('moon',x-(2 if d=='right' else -3),y,12,js=C); await g.E(f"__input.down('{d}');step(1.5)"); a=await g.E(P); await g.E(f"tap('jump',0.07);step(3);__input.up('{d}')"); print(d,a,await g.E(P))
    await g.go('moon',26,10,12,js=C); await g.E('step(1)'); await g.shot('x1');await g.go('dream',30,6,12,js=C); await g.E('step(1)'); await g.shot('x2')
    # eating in the street, both outcomes, time out, and saving / loading in the middle
    await g.E("game.set('trip',null)"); await g.go('avenue',22,18,12,js=C); 
    print(await g.E("""(async()=>{ const r=Math.random; const out=[]; const run=async(k,v)=>{ Math.random=()=>v; let ok; void game.runScript(async()=>{ok=await __other.eat(game,k)}); for(let i=0;i<200;i++){ tap('a',0.03); step(0.1); Math.random=r; await new Promise(q=>setTimeout(q,0)); if(!game.busy&&i>30) break; } return ok; };
      out.push(await run('moon',0.9), game.save.map, JSON.stringify(game.flag('trip'))); step(20); out.push(game.flag('trip').left.toFixed(1));
      const s=JSON.parse(JSON.stringify(game.save)); game.resume(s); step(1); out.push('resumed '+game.save.map+' '+game.world.def.objs.filter(o=>o.t==='wisp'&&!o.gone).length);
      for(let i=0;i<90&&game.flag('trip');i++){ step(1); await new Promise(q=>setTimeout(q,0)); } for(let i=0;i<60;i++){step(0.1); await new Promise(q=>setTimeout(q,0));} out.push('back '+game.save.map+' '+game.player.x+','+game.player.y+' busy '+game.busy);
      out.push(await run('dream',0.1), game.save.map, 'morph '+__morph.t.toFixed(0)); return out.join(' | '); })()"""))
run(f)
