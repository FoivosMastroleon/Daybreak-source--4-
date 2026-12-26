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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        # LSD
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.drugT.lsd = game.drugMax.lsd - 5)")
        for i in range(4):
            await pg.wait_for_timeout(2500); await pg.screenshot(path=O + f'lsd{i}.png')
        await E("void (game.drugT.lsd = 0)")
        print('errors', errs[:5]); await b.close()
asyncio.run(main())
