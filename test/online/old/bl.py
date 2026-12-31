import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    for i,pose in enumerate([0,1,2]):
        await g.go('xaravgi', 14, 12, 15, 7, "game.startBattle = async () => {};")
        await E("(() => { const b = game.world.def.objs.find(o => o.t === 'bench'); "+calm+" __sit(game, b); for (let i = 0; i < 90; i++) { "+calm+" game.world.ents.forEach(e => { if (Math.abs(e.x-14) < 3) e.hidden = true; }); game.update(1/30); __input.endFrame(); } game.player.sitPose = "+str(pose)+"; __seat.pose = "+str(pose)+"; __seat.poseT = 99; for (let i = 0; i < 10; i++) game.update(1/30); })()"); await g.shot(f'bn{i}', 14)
    n=0
    for m in ['xaravgi','avenue','panorama']:
        ls = await E(f"game.maps['{m}'].ladders.map(l => [l.x, l.y, game.maps['{m}'].blds[l.bld].kind, l.h])"); print(m, ls)
        for l in ls[:3]:
            await g.go(m, l[0], l[1]+1, 15, 13, ""); await E("(() => { for (let i=0;i<6;i++) { "+calm+" game.update(1/30); } })()"); await g.shot(f'ld{n}', 4); n+=1
run(f)
