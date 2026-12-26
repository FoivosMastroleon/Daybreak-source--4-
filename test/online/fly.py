import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script("window.__noAdapt = true; window.__badtrip = false;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 17*60, game.loadMap('xaravgi', 30, 40, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.ui.toasts = [])"); await pg.wait_for_timeout(3000)
        await pg.screenshot(path=O + 'fly0.png')
        for k in 'THREE': await pg.keyboard.press('Key' + k); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(1500)
        print(await E("JSON.stringify({st: __flight.st, h: __flight.h, top: __flight.top, k: game.flyK, busy: game.busy, act: game.ui.active, z: game.zoapT})"))
        await pg.screenshot(path=O + 'fly1.png')
        await E("__flight.t = 2.55"); await pg.wait_for_timeout(5000)
        print(await E("JSON.stringify({st: __flight.st, h: __flight.h, k: game.flyK, x: game.player.x, y: game.player.y})"))
        await pg.screenshot(path=O + 'fly2.png')
        await pg.keyboard.down('ArrowRight'); await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'fly3.png')
        await pg.wait_for_timeout(2500); await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('ArrowUp'); await pg.wait_for_timeout(800)
        print(await E("JSON.stringify({st: __flight.st, x: game.player.x, y: game.player.y, blocked: game.world.blocked(game.player.x, game.player.y), perch: game.world.perchAt(game.player.x, game.player.y)})"))
        await E("game.zoapT = 0"); await pg.wait_for_timeout(9000)
        print(await E("JSON.stringify({st: __flight.st, h: __flight.h, x: game.player.x, y: game.player.y, z: game.player.z, blocked: game.world.blocked(game.player.x, game.player.y), perch: game.world.perchAt(game.player.x, game.player.y), toasts: game.ui.toasts.map(t => t.text)})"))
        await pg.screenshot(path=O + 'fly4.png')
        print(errs[:4]); await b.close()
asyncio.run(main())
