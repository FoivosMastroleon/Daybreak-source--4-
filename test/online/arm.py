import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    await g.go('xaravgi', 14, 8, 15, 12, "game.world.ents.forEach(e => e.hidden = true); game.startBattle = async () => {};")
    print(await g.E("""(() => { const p = game.player; const out = []; for (let i = 0; i < 30*60; i++) { game.save.wanted = 0; game.busy = false; game.ui.say = null; game.update(1/30); __input.endFrame(); const v = __arman.armanOf(game); if (v && i % 90 === 0) out.push(i/30 + ': ' + [v.x/16, v.y/16, v.ang, v.speed, v.ai.wait, v.ai.i, v.seeT, v.yieldTo, v.stun].map(q => typeof q === 'number' ? q.toFixed(2) : q).join(' ') + ' y ' + game.aiYield(v) + ' near ' + game.world.vehicles.filter(o => o !== v && Math.hypot(o.x-v.x,o.y-v.y) < 50).map(o => o.kind + (o.x/16).toFixed(1) + ',' + (o.y/16).toFixed(1)) + ' ents ' + game.world.ents.filter(e => !e.hidden && Math.hypot(e.px-v.x,e.py-v.y)<50).map(e=>e.id) + ' act ' + game.ui.active + game.fade); } return out.join('\\n'); })()"""))
run(f)
