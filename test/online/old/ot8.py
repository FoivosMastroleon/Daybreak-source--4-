from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.log=[]; window.drain=async(n=400,sel=0)=>{ for(let i=0;i<n;i++){ if(game.brawl) return 'brawl'; if(game.cine) tap('start',0.03); if(game.ui.choice&&!game._c){game._c=1; log.push('CHOICE '+game.ui.choice.opts.join('/')); game.ui.choice.idx=Math.min(sel,game.ui.choice.opts.length-1);} else if(!game.ui.choice) game._c=0; tap('a',0.03); step(0.12); await new Promise(r=>setTimeout(r,0)); const s=game.ui.say; if(s&&log[log.length-1]!==s.text.slice(0,70)) log.push(s.text.slice(0,70)); if(!game.busy&&!game.ui.active&&!game.cine&&i>8) return i; } return -1; }; 0"""
async def f(g):
    await g.E(J); await g.go('xaravgi',22,20,12,js=C+"game.set('ch2Start');game.set('ch4Done');game.set('forestStart');game.set('forestAsked');"); await g.E("step(0.5);"+C+"game.save.money=50;0")
    await g.E("(async()=>{const m=Object.entries(game.maps).filter(([i,m])=>!m.indoor&&m.bus&&i!=='xaravgi').map(e=>e[0]); void game.runScript(()=>__SCRIPTS.obj_busstop(game,null)); await drain(40,m.indexOf('forest'));})()")
    for i in range(80):
        await g.E("(()=>{game.lastTime=performance.now()-33;game.frame(performance.now());step(0.1)})()"); s=await g.E("game.save.map+' '+game.player.x+','+game.player.y+' '+game.busy+' '+game.fade")
        if s.startswith('forest') and 'false 0' in s: break
    print(i,s); await g.shot('p3',hud=True)
run(f)
