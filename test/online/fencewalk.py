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
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle():
            for i in range(60):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await settle()
        for (x, y, d, key, nm) in [(12, 11, 'up', 'ArrowUp', 'fw_in'), (12, 6, 'down', 'ArrowDown', 'fw_out'), (7, 26, 'left', 'ArrowLeft', 'fw_side')]:
            await E(f"void (game.save.time = 13*60, game.loadMap('panorama', {x}, {y}, '{d}'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2200); await settle()
            await pg.keyboard.down(key); await pg.wait_for_timeout(3500)
            await pg.screenshot(path=O + nm + '.png'); await pg.keyboard.up(key)
            print(nm, await E("JSON.stringify([game.player.x, game.player.y])"))
        print('errors', errs); await b.close()
asyncio.run(main())
