import asyncio, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        # title camera: sample the 3D camera x over a few seconds
        xs = []
        for i in range(12):
            xs.append(await E("[Math.round(game.r3d.cam.position.x*1000)/1000, Math.round(game.r3d.cam.position.z*1000)/1000]")); await pg.wait_for_timeout(150)
        print('title cam', xs)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500)
        xs = []
        for i in range(10):
            xs.append(await E("game.cine ? [Math.round(game.r3d.cam.position.x*1000)/1000, Math.round(game.r3d.cam.position.z*1000)/1000] : null")); await pg.wait_for_timeout(150)
        print('film cam', xs)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        # LSD
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.drugT.lsd = game.drugMax.lsd - 5)")
        for i in range(4):
            await pg.wait_for_timeout(2500); await pg.screenshot(path=O + f'lsd{i}.png')
        await E("void (game.drugT.lsd = 0)")
        # walking smoothness: sample player px each frame-ish while running right
        await pg.keyboard.down('ArrowRight')
        pxs = []
        for i in range(25): pxs.append(await E("Math.round(game.player.px*10)/10")); await pg.wait_for_timeout(30)
        await pg.keyboard.up('ArrowRight')
        print('walk px', pxs)
        # Arman vs traffic: count frames where his scooter overlaps a traffic car
        await pg.wait_for_timeout(500)
        ov = await E("""new Promise(res => { let n = 0, f = 0; const t0 = performance.now(); const tick = () => { const v = __arman.armanOf(game); if (v) { f++; for (const c of game.world.activeCars()) if (v.x > c.x - 2 && v.x < c.x + c.w + 2 && v.y > c.y - 2 && v.y < c.y + c.h + 2) { n++; break; } } if (performance.now() - t0 < 25000) requestAnimationFrame(tick); else res([n, f]); }; tick(); })""")
        print('arman overlaps/frames', ov)
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
