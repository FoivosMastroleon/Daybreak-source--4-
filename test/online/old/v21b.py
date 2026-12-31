import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle(n=60):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine && !game.loading"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        await E("void (game.save.time = 13*60, game.loadMap('panorama', 25, 22, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500); await settle()
        p0 = await E("[game.player.x, game.player.y]")
        await pg.keyboard.down('ArrowDown'); await pg.wait_for_timeout(50); await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(500); await pg.screenshot(path=O + 'v_diag.png'); await pg.wait_for_timeout(1000); await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('ArrowDown')
        await pg.wait_for_timeout(400); print('diagonal', p0, '->', await E("[game.player.x, game.player.y]"))
        await E("void game.runScript(() => game.travelWithLoading('xaravgi', RM.x('xaravgi', 22), RM.y('xaravgi', 4), 'down'))")
        await pg.wait_for_timeout(2200); await pg.screenshot(path=O + 'v_loading.png')
        await pg.wait_for_timeout(6000); await settle()
        # chapter film 1
        await E("void game.runScript(() => window.__film(game, 1))")
        await pg.wait_for_timeout(3500); await pg.screenshot(path=O + 'v_film1.png')
        for i in range(3):
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(3000)
            await pg.screenshot(path=O + f'v_film{i+2}.png')
        await settle(); print('after film', await E("JSON.stringify([game.save.map, game.player.x, game.player.y, !!game.cine])"))
        print('errors', errs); await b.close()
asyncio.run(main())
