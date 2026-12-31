import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    ids = await g.E("Object.keys(game.maps)")
    for i, m in enumerate(ids):
        sp = await g.E(f"(() => {{ const d = game.maps['{m}'], W = d.w, H = d.h; game.loadMap('{m}', 1, 1, 'down'); const w = game.world; let b = null, bd = 1e9; for (let y = 1; y < H; y++) for (let x = 1; x < W; x++) if (!w.blocked(x, y)) {{ const q = Math.hypot(x - W / 2, y - H / 2); if (q < bd) {{ bd = q; b = [x, y]; }} }} return b; }})()")
        n = len(g.errs); await g.go(m, sp[0], sp[1]); await g.shot(f'am_{m}', 1)
        if len(g.errs) > n: print('ERRS in', m, g.errs[n:])
    print(' '.join(ids))
run(f, gfx=sys.argv[1] if len(sys.argv) > 1 else 'cine')
