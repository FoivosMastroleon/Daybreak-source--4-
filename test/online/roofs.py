import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    r = await g.E("""(() => { const o = []; for (const id of ['xaravgi','panorama','paliatzi','petarSt']) { const m = game.maps[id]; const b = m.blds.find(q => q.kind === 'house' && q.w >= 4) || m.blds[0]; const a = m.blds.find(q => q.kind === 'apt' && q.w >= 6) || m.blds[1]; o.push([id, b.x + 2, b.y + b.h - 2, b.kind], [id, a.x + 3, a.y + a.h - 2, a.kind]); } return o; })()""")
    print(r)
    for i, q in enumerate(r[:6]):
        await g.go(q[0], q[1], q[2], 16, 24, "game.player.z = game.player.zFrom = game.world.perchAt(game.player.x, game.player.y);"); await g.shot(f'rf{i}', 3)
run(f)
