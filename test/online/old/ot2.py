# plays the whole forest mission with real scripts: every dialogue is clicked through, picks option `ans`
from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.log=[]; window.play=(max=60,ans=0)=>{ let last=''; for(let t=0;t<max;t+=1/30){ const s=game.ui.say; const tx=s&&(s.text||s.full||JSON.stringify(s).slice(0,120)); if(tx&&tx!==last){last=tx; log.push(tx.slice(0,110));} if(Math.round(t*30)%4===0) tap('a',0.03); else {game.update(1/30); __input.endFrame();} if(!game.busy&&!game.ui.active&&!game.cine&&t>1) return t; } return -1; };
window.drain=async(max,ans)=>{ for(let i=0;i<400;i++){ if(game.cine) {tap('start',0.03); } tap('a',0.03); step(0.12); await new Promise(r=>setTimeout(r,0)); const s=game.ui.say; const tx=s&&(s.text||s.full||s.t||JSON.stringify(s).slice(0,120)); if(tx&&log[log.length-1]!==String(tx).slice(0,120)) log.push(String(tx).slice(0,120)); if(!game.busy&&!game.ui.active&&!game.cine&&i>8) return i; } return -1; };"""
async def f(g):
    await g.E(J); await g.go('panorama',30,20,12,js=C+"game.set('ch2Start');game.set('ch3Done');game.set('ch4Start');game.set('ch4Deal');game.set('binoCar');game.set('binoCarDone');game.set('ch4Done');game.set('obj','GO TO SLEEP');")
    st="[game.save.map,game.flag('obj'),game.busy,game.player.x,game.player.y,JSON.stringify(game.flag('trip')),log.splice(0).join('\\n   ')].join(' | ')"
    await g.E("step(3)"); print('begin',await g.E("drain()"), await g.E(st))
    print('target',await g.E("JSON.stringify(__HOOKS?.mainTarget?.(game)||0)"))
    await g.go('forest',23,8,12,js=C); print('talk1',await g.E("(async()=>{const e=game.world.ents.find(e=>e.id==='thymios');void game.runScript(()=>__SCRIPTS.thymios(game,e));return await drain()})()"),await g.E(st))
    for k in ['a1','a2','a3']: print(k,await g.E(f"(async()=>{{game.lastObj=game.world.def.objs.find(o=>o.id==='{k}');void game.runScript(()=>__SCRIPTS.obj_amanita(game,null));return await drain()}})()"))
    await g.E("game.set('beatPoachers')"); print('hive',await g.E("(async()=>{void game.runScript(()=>__SCRIPTS.obj_wildhive(game,null));return await drain()})()"),await g.E(st))
    for w,ob in [('dream','pigeonking'),('moon','moonqueen')]:
        print(w,await g.E("(async()=>{const e=game.world.ents.find(e=>e.id==='thymios');void game.runScript(()=>__SCRIPTS.thymios(game,e));return await drain()})()"),await g.E(st)); await g.E("step(1)"); await g.shot('go_'+w,hud=True)
        print(await g.E("JSON.stringify(game.world.def.objs.filter(o=>o.t==='wisp').map(o=>[o.x,o.y,!!o.gone]))"))
        # reachability of the giver: tiles next to it, and jumps
        for i in range(3): await g.E("(()=>{const o=game.world.def.objs.find(o=>o.t==='wisp'&&!o.gone);if(!o)return;const p=game.player;p.x=o.x;p.y=o.y;p.px=o.x*16;p.py=o.y*16;step(0.2)})()")
        print('got',await g.E(st))
        print('king',await g.E(f"(async()=>{{void game.runScript(()=>__SCRIPTS.obj_{ob}(game,null));return await drain()}})()"),await g.E(st))
    print(await g.E("JSON.stringify([game.save.bag,game.flag('forestDone'),game.save.money])"))
run(f)
