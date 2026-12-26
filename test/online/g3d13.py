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
        await E("void (game.save.time = 13*60, game.loadMap('home', 4, 6, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'a0_home.png')
        await E("void (game.loadMap('home', 2, 5, 'up'), game.fade = 0, game.fadeTarget = 0, game.save.bag.kalizoap = 2)"); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=O + 'a1_ask.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1300); await pg.screenshot(path=O + 'a2_bong.png')
        await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'a3_exhale.png')
        for i in range(10):
            if await E("!game.busy && !game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(3500); await pg.screenshot(path=O + 'a4_high_home.png')
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'a5_high_out.png')
        await E("void (game.zoapT = 0)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'a6_names.png')
        # joint smoke outside (from inventory) mid-pose
        await E("void game.runScript(() => game.smokeZoap(false))"); await pg.wait_for_timeout(1300); await pg.screenshot(path=O + 'a7_joint.png')
        # close-up of Marmito: a face shot
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
