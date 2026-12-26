import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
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
        # put Marmito straight onto a roof: the row of roof tiles right of the first ladder
        await E("(() => { const l = game.maps.xaravgi.ladders[0]; game.loadMap('xaravgi', l.x, l.y - 1, 'right'); game.fade = 0; game.fadeTarget = 0; const p = game.player; p.z = p.zFrom = game.world.perchAt(p.x, p.y); })()")
        await pg.wait_for_timeout(1500)
        st = "JSON.stringify([game.player.x, game.player.y, Math.round(game.player.z*10)/10, game.player.moving, Math.round(game.player.t*100)/100, game.player.jumpT||0, game.player.rollT||0])"
        print('start', await E(st))
        # walk right and press F mid-step
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(40)
        print('walking', await E(st))
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(30)
        print('after F', await E(st))
        await pg.keyboard.up('ArrowRight'); await pg.wait_for_timeout(1500)
        print('landed', await E(st))
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(40)
        print('walking', await E(st))
        await pg.keyboard.down('KeyX'); await pg.wait_for_timeout(40); await pg.keyboard.up('KeyX'); await pg.wait_for_timeout(30)
        print('after X', await E(st))
        await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(1500)
        print('end', await E(st)); print(errs); await b.close()
asyncio.run(main())
