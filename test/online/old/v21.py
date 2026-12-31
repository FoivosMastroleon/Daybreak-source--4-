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
        # diagonal walk
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500); await settle()
        p0 = await E("[game.player.x, game.player.y]")
        await pg.keyboard.down('ArrowDown'); await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('ArrowDown')
        await pg.wait_for_timeout(400); print('diagonal', p0, '->', await E("[game.player.x, game.player.y]"))
        # LSD spirals
        await E("void (game.drugT.lsd = game.drugMax.lsd - 8)"); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + 'v_lsd.png'); await E("void (game.drugT.lsd = 0)")
        # follower climbing: recruit Tamaloo, go to a ladder, climb
        await E("void (game.addTamaloo(), game.placeFollower())")
        L = await E("(() => { const l = game.maps.xaravgi.ladders[0]; return [l.x, l.y]; })()")
        await E(f"void (game.loadMap('xaravgi', {L[0]}, {L[1]}, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2000); await settle()
        print('follower', await E("JSON.stringify(game.follower && [game.follower.x, game.follower.y])"))
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(150); await pg.keyboard.up('ArrowUp')
        await pg.wait_for_timeout(2300); await pg.screenshot(path=O + 'v_fclimb.png')
        await pg.wait_for_timeout(2500)
        print('after climb', await E("JSON.stringify([game.player.x, game.player.y, game.player.z, game.follower.x, game.follower.y, game.follower.z])"))
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(700); await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(900)
        print('roof walk', await E("JSON.stringify([game.player.x, game.player.y, game.player.z, game.follower.x, game.follower.y, game.follower.z])"))
        await pg.screenshot(path=O + 'v_froof.png')
        # bus loading screen
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0, game.save.money = 50)"); await pg.wait_for_timeout(1500); await settle()
        await E("void game.runScript(() => game.travelWithLoading('panorama', RM.x('panorama', 5), RM.y('panorama', 6), 'down'))")
        await pg.wait_for_timeout(1800); await pg.screenshot(path=O + 'v_loading.png')
        await pg.wait_for_timeout(5000); await settle(); print('after bus', await E("game.save.map"))
        # chapter film
        await E("void game.runScript(async () => { const m = await import('./intro.js').catch(() => null); })")
        print('errors', errs); await b.close()
asyncio.run(main())
