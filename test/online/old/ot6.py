from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.log=[]; window.drain=async(n=400,sel=0)=>{ for(let i=0;i<n;i++){ if(game.brawl) return 'brawl'; if(game.cine) tap('start',0.03); if(game.ui.choice&&!game._c){game._c=1; log.push('CHOICE '+game.ui.choice.opts.join('/')); game.ui.choice.idx=Math.min(sel,game.ui.choice.opts.length-1);} else if(!game.ui.choice) game._c=0; tap('a',0.03); step(0.12); await new Promise(r=>setTimeout(r,0)); const s=game.ui.say; if(s&&log[log.length-1]!==s.text.slice(0,70)) log.push(s.text.slice(0,70)); if(!game.busy&&!game.ui.active&&!game.cine&&i>8) return i; } return -1; }; 0"""
async def f(g):
    await g.E(J); await g.go('forest',39,13,12,js=C+"game.set('ch2Start');game.set('ch4Done');game.set('forestStart');game.set('forestAsked');"); await g.E("step(0.5);"+C+"0")
    await g.E("__input.down('up');step(1.5);__input.up('up');0"); print('poachers',await g.E("drain(60)"),await g.E("[game.scene,!!game.brawl,game.player.x,game.player.y,log.splice(0).join(' | ')].join()")); await g.shot('p1',hud=True); await g.E("step(1);0"); await g.shot('p2',hud=True)
    print(await g.E("game.brawl?game.brawl.bodies.map(b=>[b.look?.style,b.x|0,b.y|0].join()).join(' '):''"))
    await g.go('panorama',30,20,12,js=C+"game.brawl=null;game.scene='world';game.set('beatPoachers');"); await g.E("step(0.5);"+C+"game.set('forestDone');game.save.money=500;0")
    for s in ['panDealerShop','cosmiDealer','lakis']: print(s,await g.E(f"(async()=>{{void game.runScript(()=>__SCRIPTS.{s}(game,null));const r=await drain(30); {C} return r+' '+log.splice(0).join(' | ')}})()"))
    await g.E("game.later=null;game.fade=0;0"); await g.go('avenue',22,18,12,js=C)
    print('use',await g.E("""(async()=>{game.save.bag.amanita=2; void game.runScript(async()=>{const ok=await game.useItem('amanita'); window.__ok=ok;}); const r=await drain(60); return r+' ok='+window.__ok+' map='+game.save.map+' morph='+__morph.t.toFixed(0)+' '+log.splice(0).join('|')})()"""))
    # bus: list and ride to the forest
    await g.E("game.set('trip',null);__morph.t=0;0"); await g.go('xaravgi',22,20,12,js=C)
    print('bus',await g.E("(async()=>{const m=Object.entries(game.maps).filter(([i,m])=>!m.indoor&&m.bus&&i!=='xaravgi').map(e=>e[0]); void game.runScript(()=>__SCRIPTS.obj_busstop(game,null)); const r=await drain(300,m.indexOf('forest')); return m.join()+' -> '+game.save.map+' '+game.player.x+','+game.player.y+' '+r})()"))
    await g.E("step(1);void game.openMap();step(1);0"); await g.shot('p3',hud=True)
run(f)
