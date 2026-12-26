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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        L = await E("(() => { const l = game.maps.xaravgi.ladders[0]; return [l.x, l.y]; })()")
        await E(f"void (game.save.time = 13*60, game.loadMap('xaravgi', {L[0]}, {L[1]}, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(150); await pg.keyboard.up('ArrowUp')
        for i in range(60):
            if await E("!game.climb && !game.player.moving && game.player.z > 4"): break
            await pg.wait_for_timeout(250)
        print('on roof', await E("JSON.stringify([game.player.x, game.player.y, game.player.z, game.player.dir])"))
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(300); await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(500)
        print('walked', await E("JSON.stringify([game.player.x, game.player.y, game.player.z, game.player.dir])"))
        await pg.keyboard.down('KeyF'); await pg.wait_for_timeout(60); await pg.keyboard.up('KeyF')
        for i in range(4):
            print('jump', i, await E("JSON.stringify([game.player.jumpT, game.player.jumpH, game.player.z, game.player.x])")); await pg.wait_for_timeout(100)
        await pg.wait_for_timeout(600)
        await pg.keyboard.down('KeyX'); await pg.wait_for_timeout(60); await pg.keyboard.up('KeyX'); await pg.wait_for_timeout(100)
        print('roll', await E("JSON.stringify([game.player.rollT, game.player.z, game.player.x])"))
        print(errs); await b.close()
asyncio.run(main())
