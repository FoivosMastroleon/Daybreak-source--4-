import asyncio, sys, time
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1200, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') else None)
        t0 = time.time(); await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000); print('loaded', round(time.time() - t0, 1), await pg.evaluate("!!game.r3d"))
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/00_title.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        print('scene', await pg.evaluate("[game.scene, game.save.map, game.busy]"))
        shots = sys.argv[1:] or ['xaravgi,22,20,12', 'xaravgi,22,20,21.5']
        for i, s in enumerate(shots):
            m, x, y, h = s.split(','); 
            await pg.evaluate(f"void (game.save.time = {float(h)}*60, game.loadMap('{m}', {x}, {y}, 'down'), game.fade = 0)")
            await pg.wait_for_timeout(6000)
            await pg.screenshot(path=f'/home/claude/xaravgi/shots3d/{i+1:02d}_{m}_{h}.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
