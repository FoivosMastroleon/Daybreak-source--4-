import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    await g.go('xaravgi', 20, 12, 15, 7, "game.startBattle = async () => {};")
    for i,pose in enumerate([1,2]):
        await E("(() => { __seat.st = 'off'; const p = game.player; const b = game.world.def.objs.filter(o => o.t === 'bench')[1]; p.x = 20; p.y = 13; p.px = 320; p.py = 208; "+calm+" game.world.ents.forEach(e => { if (Math.abs(e.x-21) < 3) { e.hidden = true; e.seat = null; } }); if ("+str(i)+") { const z = game.world.ents.find(e => e.id === 'kormazGuy'); z.hidden = false; z.away = false; z.busy = true; z.x = 21; z.y = 11; z.seat = { b, k: 1, up: false, t: 0, fx: 21, fy: 11 }; z.sitPose = 1; } __sit(game, b); for (let i = 0; i < 120; i++) { "+calm+" game.update(1/30); __input.endFrame(); } __seat.pose = "+str(pose)+"; __seat.poseT = 99; for (let i = 0; i < 10; i++) game.update(1/30); })()"); print(await E("__seat.st")); await g.shot(f'bq{i}', 14)
    # from across the street, and climbing
    for n,(m,x,y,d) in enumerate([('xaravgi',49,40,22),('xaravgi',38,40,22),('xaravgi',38,18,22),('avenue',28,10,20),('avenue',19,7,20),('panorama',7,19,20),('avenue',1,10,20)]):
        await g.go(m, x, y, 15, d, ""); await E("(() => { game.player.hidden = false; for (let i=0;i<4;i++) { "+calm+" game.update(1/30); } })()"); await g.shot(f'lq{n}', 5)
    await g.go('avenue', 28, 8, 15, 11, ""); await E("(() => { const l = game.world.def.ladders.find(l => l.x === 28); game.startClimb(l, false); for (let i=0;i<26;i++) { "+calm+" game.update(1/30); } })()"); await g.shot('lq7', 6)
run(f)
