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
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await E("void (game.loadMap('cafe', 8, 2, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2000)
        await E("void game.runScript(async () => { await game.startBattle([['gambler', 6], ['drunk', 7]], 'COFFEESHOP REGULARS', 0); })")
        for i in range(4):
            await pg.wait_for_timeout(2500)
            print(await E("JSON.stringify([game.brawl && [game.brawl.bx0, game.brawl.by0, game.brawl.bx1, game.brawl.by1], game.brawl && game.brawl.bodies.map(b => [b.side, Math.round(b.x), Math.round(b.y), b.state])])"))
            await pg.screenshot(path=O + f'cf{i}.png')
        print('errors', errs); await b.close()
asyncio.run(main())
