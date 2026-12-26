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
        E = pg.evaluate
        for i in range(80):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        # cluttered street spots: next to a building edge, parked cars, the kiosk, the playground fence
        spots = await E("""(() => { const out = []; for (const [m, x, y] of [['xaravgi', 24, 12], ['xaravgi', 12, 18], ['avenue', 22, 18], ['xaravgi', 36, 30], ['panorama', 60, 19], ['xaravgi', 13, 25]]) out.push([m, x, y]); return out; })()""")
        tot_in = tot_far = 0
        for (m, tx, ty) in spots:
            await E(f"void (game.loadMap('{m}', {tx}, {ty}, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1200)
            await E("void game.runScript(async () => { await game.startBattle([['goon', 6], ['goon', 6], ['goon', 6]], 'TEST', 0); })")
            await pg.wait_for_timeout(1500)
            # player stands still (big HP), foes must come; every so often blast someone toward a wall
            await E("(() => { const br = game.brawl; for (const b of br.bodies) if (b.side === 'ally') { b.f.hp = 9999; b.max = 9999; } })()")
            res = await E("""new Promise(res => { let inside = 0, samples = 0, minD = 1e9, reached = 0; const t0 = performance.now(); const br = game.brawl;
              const tick = () => { if (!game.brawl) return res([inside, samples, -1, reached]); samples++;
                const me = br.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai');
                for (const b of br.bodies) { if (b.gone) continue; if (!br.free(b.x, b.y)) inside++; }
                const foes = br.bodies.filter(b => b.side === 'foe' && !b.gone && b.state !== 'down');
                for (const f of foes) { const d = Math.hypot(f.x - me.x, f.y - me.y); minD = Math.min(minD, d); if (d < 24) reached++; }
                if (samples % 25 === 0 && foes.length) { const f = foes[samples % foes.length], a = Math.random() * 6.28; f.vx = Math.cos(a) * 420; f.vy = Math.sin(a) * 420; f.state = 'hurt'; f.t = 0; f.dur = 0.4; }
                if (performance.now() - t0 < 14000) requestAnimationFrame(tick); else res([inside, samples, Math.round(minD), reached]); };
              tick(); })""")
            near = await E("(() => { const br = game.brawl; if (!br) return null; const me = br.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai'); return br.bodies.filter(b => b.side === 'foe' && !b.gone).map(f => Math.round(Math.hypot(f.x - me.x, f.y - me.y))); })()")
            print(m, tx, ty, 'inside-wall samples', res[0], '/', res[1], 'closest', res[2], 'frames-in-reach', res[3], 'final dists', near); sys.stdout.flush()
            tot_in += res[0]
            await E("void (game.brawl && (game.brawl.bodies.filter(b => b.side === 'foe').forEach(b => { b.f.hp = 0; b.state = 'down'; b.gone = true; })))")
            for i in range(40):
                if not await E("!!game.brawl || game.busy"): break
                await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        print('total inside', tot_in, errs[:3]); await b.close()
asyncio.run(main())
