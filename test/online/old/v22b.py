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
        print(await E("JSON.stringify(Object.fromEntries(Object.entries(game.maps).filter(([i, m]) => !m.indoor).map(([i, m]) => [i, m.bus])))"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle(n=60):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine && !game.loading"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        await E("(() => { game.save.time = 13*60; const b = game.maps.kormazSt.bus; game.loadMap('kormazSt', b.ax, b.ay, 'down'); game.fade = 0; game.fadeTarget = 0; })()"); await pg.wait_for_timeout(1800); await settle()
        await pg.screenshot(path=O + 'w_stopK.png')
        await E("(() => { game.player.x = 15; game.player.y = 11; game.player.px = 15*16; game.player.py = 11*16; })()"); await pg.wait_for_timeout(1200); await pg.screenshot(path=O + 'w_stopK2.png')
        await E("void game.runScript(() => window.__bus(game))")
        for i in range(8):
            await pg.wait_for_timeout(500)
            if await E("!!game.ui.menu || !!(game.ui.choice)"): break
        await pg.wait_for_timeout(2500); await pg.screenshot(path=O + 'w_busmenu.png')
        for k in ['ArrowDown'] * 5: await pg.keyboard.press(k); await pg.wait_for_timeout(200)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(800)
        for i in range(2): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(700)
        await pg.wait_for_timeout(6500); await settle()
        print('after bus', await E("JSON.stringify([game.save.map, game.player.x, game.player.y])"))
        await pg.screenshot(path=O + 'w_arrive.png')
        print('errors', errs); await b.close()
asyncio.run(main())
