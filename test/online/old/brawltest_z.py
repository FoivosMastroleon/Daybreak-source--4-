import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        # tight spots: tiles next to 2+ solid neighbours
        spots = await E("""(() => { const w = game.world, W = w.w, out = [];
          for (let y = 2; y < w.h - 2; y++) for (let x = 2; x < W - 2; x++) { if (w.solid[y*W+x]) continue;
            let n = 0; for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) n += w.solid[(y+dy)*W+x+dx] ? 1 : 0;
            if (n >= 2 && !out.some(q => Math.abs(q[0]-x) + Math.abs(q[1]-y) < 6)) out.push([x,y]); }
          const r = []; for (let i = 0; i < 4; i++) r.push(out[Math.floor(i * out.length / 4)]); return r; })()""")
        bad = 0
        for k, (tx, ty) in enumerate(spots):
            await E(f"void (game.player.x = {tx}, game.player.y = {ty}, game.player.px = {tx}*16, game.player.py = {ty}*16, game.player.z = 0, game.player.zFrom = 0)")
            await pg.wait_for_timeout(200)
            await E("void (game.zoapT = 60)")
            await E("void game.runScript(async () => { await game.startBattle([['cop', 3], ['cop', 3], ['cop', 3]], 'TEST', 0); })")
            await pg.wait_for_timeout(2200)
            moved = []
            for key in ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown']:
                p0 = await E("(() => { const b = game.brawl && game.brawl.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai'); return b ? [b.x, b.y] : null })()")
                await pg.keyboard.down(key); await pg.wait_for_timeout(500); await pg.keyboard.up(key)
                p1 = await E("(() => { const b = game.brawl && game.brawl.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai'); return b ? [b.x, b.y] : null })()")
                if p0 and p1: moved.append(round(abs(p1[0]-p0[0]) + abs(p1[1]-p0[1])))
            ok = sum(1 for m in moved if m > 4) >= 2
            if not ok: bad += 1
            if k in (0, 5): await pg.screenshot(path=f'/home/claude/xaravgi/shots3d/96_brawl{k}.png')
            print('spot', tx, ty, 'moves', moved, 'OK' if ok else 'STUCK'); sys.stdout.flush()
            # end the fight
            await E("void (game.brawl && (game.brawl.bodies.filter(b => b.side === 'foe').forEach(b => { b.f.hp = 0; b.state = 'down'; b.gone = true; })))")
            for i in range(30):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active"): break
                await pg.keyboard.press('Space'); await pg.wait_for_timeout(300)
            await E("void (game.save.hp && 0, game.player && 0)")
        print('stuck spots', bad, 'errors', errs[:5]); await b.close()
asyncio.run(main())
