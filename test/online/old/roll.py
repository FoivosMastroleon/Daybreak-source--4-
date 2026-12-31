import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await E("void (game.loadMap('panorama', 25, 22, 'right'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        await E("window.__freeze = (u) => { const p = game.player; p.rollDur = 0.46; p.rollT = 0.46 * (1 - u); game.update = ((orig) => function (dt) { return; })(game.update); }")
        for i, u in enumerate([0.15, 0.3, 0.45, 0.6, 0.75, 0.9]):
            await E(f"void (game.player.rollDur = 0.46, game.player.rollT = 0.46 * (1 - {u}))"); await pg.wait_for_timeout(60)
            await E(f"void (game.player.rollDur = 0.46, game.player.rollT = 0.46 * (1 - {u}))"); await pg.wait_for_timeout(250)
            await pg.screenshot(path=O + f'rr{i}.png', clip={'x': 400, 'y': 250, 'width': 220, 'height': 200})
        await b.close()
asyncio.run(main())
