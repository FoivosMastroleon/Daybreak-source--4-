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
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        await E("void (game.save.time = 15*60, game.set('cg7Back'), game.save.party[0].gear.outfit = 'cghood', game.loadMap('paliatzi', 16, 8, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(3000); await settle()
        await pg.screenshot(path=O + 'cg0_street.png')
        await E("void (game.loadMap('paliatzi', 15, 12, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500); await settle()
        await pg.screenshot(path=O + 'cg1_park.png')
        await E("void (game.loadMap('casagrande', 6, 7, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(3000); await settle()
        await pg.screenshot(path=O + 'cg2_house.png')
        await E("void (game.save.flags.met = Object.assign(game.save.flags.met || {}, { drlove: true, soroupis: true, nitsiokan: true }))")
        await E("void game.runScript(() => game.openPeople())"); await pg.wait_for_timeout(1500)
        for i in range(6): await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(200)
        await pg.wait_for_timeout(1200); await pg.screenshot(path=O + 'cg3_card.png')
        await pg.keyboard.press('ArrowLeft'); await pg.wait_for_timeout(1200); await pg.screenshot(path=O + 'cg4_card.png')
        print('errors', errs); await b.close()
asyncio.run(main())
