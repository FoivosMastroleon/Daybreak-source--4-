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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        await E("void (game.save.time = 13*60, game.loadMap('kormazSt', 10, 10, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        print(await E("game.world.vehicles.map(v => [v.kind, Math.round(v.x), Math.round(v.y)])"))
        await E("(() => { const v = game.world.vehicles.find(v => v.kind !== 'car'); game.player.x = Math.round(v.x/16); game.player.y = Math.round(v.y/16)+1; game.enterVehicle(v); })()")
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(1800); await pg.screenshot(path=O + '50_bike.png'); await pg.keyboard.up('ArrowRight')
        await E("void game.addWanted(2)"); await pg.wait_for_timeout(5000); await pg.screenshot(path=O + '51_police.png')
        print(await E("[game.wanted, game.world.vehicles.filter(v => v.pursuit).length, game.world.ents.filter(e => e.id.startsWith('cop')).length]"))
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
