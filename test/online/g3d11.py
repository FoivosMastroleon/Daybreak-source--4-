import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        shots = [('xaravgi', 24, 12, 11), ('xaravgi', 6, 16, 16), ('kormazSt', 13, 9, 13), ('panorama', 26, 21, 12), ('xaravgi', 24, 12, 21.7), ('avenue', 22, 17, 18.6)]
        for i, (m, x, y, h) in enumerate(shots):
            await E(f"void (game.save.time = {h}*60, game.loadMap('{m}', {x}, {y}, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(3500)
            await pg.screenshot(path=O + f'80_real_{i}.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
