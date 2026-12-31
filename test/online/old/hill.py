import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        print(await E("JSON.stringify([game.maps.panorama.objs.filter(o => o.t === 'shelter'), game.maps.panorama.hills])"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 17*60, game.loadMap('panorama', 59, 16, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'h_hill.png')
        await E("void (game.loadMap('panorama', 60, 22, 'up'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'h_kiosk.png')
        print(errs); await b.close()
asyncio.run(main())
