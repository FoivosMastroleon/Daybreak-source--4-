from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.log=[]; window.drain=async(n=400,sel=0)=>{ for(let i=0;i<n;i++){ if(game.brawl) return 'brawl'; if(game.cine) tap('start',0.03); if(game.ui.choice&&!game._c){game._c=1; log.push('CHOICE '+game.ui.choice.opts.join('/')); game.ui.choice.idx=Math.min(sel,game.ui.choice.opts.length-1);} else if(!game.ui.choice) game._c=0; tap('a',0.03); step(0.12); await new Promise(r=>setTimeout(r,0)); const s=game.ui.say; if(s&&log[log.length-1]!==s.text.slice(0,70)) log.push(s.text.slice(0,70)); if(!game.busy&&!game.ui.active&&!game.cine&&i>8) return i; } return -1; }; 0"""
async def f(g):
    await g.E(J); await g.go('xaravgi',22,20,12,js=C+"game.set('ch2Start');game.set('ch4Done');game.set('forestStart');game.set('forestAsked');"); await g.E("step(0.5);"+C+"game.save.money=50;0")
    print('bus',await g.E("(async()=>{const m=Object.entries(game.maps).filter(([i,m])=>!m.indoor&&m.bus&&i!=='xaravgi').map(e=>e[0]); void game.runScript(()=>__SCRIPTS.obj_busstop(game,null)); const r=await drain(700,m.indexOf('forest')); return game.save.map+' '+game.player.x+','+game.player.y+' '+r+log.splice(0).join('|')})()"))
    await g.shot('p3',hud=True)
    await g.go('forest',39,11,12,js=C); print(await g.E("[9,10,11].map(y=>game.world.blocked(39,y,game.player)).join()+JSON.stringify(game.world.ents.filter(e=>e.id==='poacher').map(e=>[e.x,e.y,e.dir,e.hidden]))"))
    await g.E("step(0.5);tap('up',0.3);step(1);0"); print(await g.E("drain(60)"),await g.E("[game.scene,!!game.brawl,game.player.x,game.player.y,log.splice(0).join(' | ')].join()")); await g.shot('p1',hud=True); await g.E("step(2);0"); await g.shot('p2',hud=True)
run(f)
