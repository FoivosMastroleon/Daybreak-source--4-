import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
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
        for m in ['xaravgi', 'panorama']:
            await E(f"void (game.save.time = 13*60, game.loadMap('{m}', 5, 5, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
            gs = await E("(() => { const out = []; game.r3d.scene.traverse(o => { if (o.isMesh && o.material && o.material.map && o.material.map.image && o.material.map.image.width === 1024 && o.material.map.image.height === 420) out.push([Math.round(o.position.x / 1.5), Math.round(o.position.z / 1.5), +o.rotation.y.toFixed(2)]); }); return out; })()")
            print(m, len(gs), gs[:12])
            for i, g in enumerate([q for q in gs if abs(q[2]) < 0.5][:3]):
                x, z, ry = g
                tx = x + (2 if ry > 0.5 else -2 if ry < -0.5 else 0); tz = z + (0 if abs(ry) > 0.5 else 2)
                await E(f"void (game.loadMap('{m}', {tx}, {tz}, 'down'), game.fade = 0)"); await pg.wait_for_timeout(2500)
                await pg.screenshot(path=O + f'76_graff_{m}_{i}.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
