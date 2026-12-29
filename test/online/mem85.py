# does anything pile up? six areas, three rounds, a fight in each round
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0")
    for k in range(4):
        for m in ('xaravgi','panorama','avenue','kritisSt','hollow','harbor','restaurant','lantern'):
            await g.go(m,20 if m!='restaurant' else 6,10 if m!='restaurant' else 6,13); await E("(async()=>{for(let i=0;i<4;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,0))}})()")
        await E("(async()=>{void game.runScript(()=>game.startBattle([['thug',4],['hooligan',4],['graffiti',4],['pickpocket',4],['thug',4]],'T',50,[]));for(let i=0;i<40;i++){step(.05);if(i%4===0)await W8()}game.brawl.outcome='win';game.brawl.endT=0;for(let i=0;i<60;i++){tap('a',.03);step(.05);if(i%4===0)await W8()}})()")
        P('round %d '%k+str(await E("(()=>{const r=game.r3d,i=r.renderer.info;return JSON.stringify({tex:i.memory.textures,geo:i.memory.geometries,progs:i.programs.length,worlds:r.worlds.size,spare:r.spare,onstage:r.insts.size,js:Math.round((performance.memory?.usedJSHeapSize||0)/1e6),scene:r.scene.children.length})})()")))
run(f)
