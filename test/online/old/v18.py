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
        # walk into the side of the parked car at (816,616) (ang 0: length along x) from below
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 51, 40, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500); await settle()
        await pg.screenshot(path=O + 'c0_before.png')
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(1800); await pg.screenshot(path=O + 'c1_lean.png'); await pg.keyboard.up('ArrowUp')
        print('player', await E("JSON.stringify([game.player.x, game.player.y, game.leanCur])"))
        for (x, y, d, nm) in [(5, 10, 'up', 'f0_corner'), (40, 30, 'right', 'f1_cafecorner'), (31, 30, 'down', 'f2_botgate')]:
            await E(f"void (game.loadMap('panorama', {x}, {y}, '{d}'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500); await settle()
            await pg.screenshot(path=O + nm + '.png')
        await E("void (game.loadMap('xaravgi', 17, 46, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500); await settle()
        await pg.screenshot(path=O + 'cs_front.png')
        await E("void (game.loadMap('cafe', 8, 3, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2000); await settle()
        await E("void game.runScript(async () => { await game.startBattle([['gambler', 6], ['drunk', 7]], 'COFFEESHOP REGULARS', 0); })")
        await pg.wait_for_timeout(5000); await pg.screenshot(path=O + 'cs_fight.png')
        print(await E("JSON.stringify(game.brawl && game.brawl.bodies.map(b => [b.side, Math.round(b.x), Math.round(b.y), game.brawl.free(b.x, b.y)]))"))
        print('errors', errs); await b.close()
asyncio.run(main())
