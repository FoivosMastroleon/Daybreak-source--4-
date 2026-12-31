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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + '30_prologue.png')
        for i in range(6): await pg.keyboard.press('Space'); await pg.wait_for_timeout(700)
        await pg.screenshot(path=O + '31_prologue2.png')
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        # intro film
        await E("void game.runScript(() => game.playIntro())"); await pg.wait_for_timeout(9000); await pg.screenshot(path=O + '32_intro_a.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(6000); await pg.screenshot(path=O + '33_intro_b.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(6000); await pg.screenshot(path=O + '34_intro_c.png')
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(3000)
        for i in range(40):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 15*60, game.loadMap('themap', 6, 6, 'up'), game.fade = 0)"); await pg.wait_for_timeout(3000)
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(1500); await pg.screenshot(path=O + '35_mapview.png')
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(800); await pg.keyboard.press('KeyI'); await pg.wait_for_timeout(1500); await pg.screenshot(path=O + '36_inventory.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
