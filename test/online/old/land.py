import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 900, 'height': 660})
        await ctx.add_init_script("window.__noAdapt = true; localStorage.setItem('xaravgi-gfx','cur')")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.loadMap('xaravgi', 30, 40, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(2000)
        for k in 'THREE': await pg.keyboard.press('Key' + k); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(1500); await E("__flight.t = 2.55"); await pg.wait_for_timeout(1500)
        # over a building, then one wears off
        r = await E("""(() => { const w = game.world, b = w.def.blds.find(b => b.w >= 3 && b.h >= 3); const p = game.player; p.x = p.fx = b.x + 1; p.y = p.fy = b.y + 1; p.px = p.x * 16; p.py = p.y * 16; game.zoapT = 0; return JSON.stringify({bx: p.x, by: p.y, perch: w.perchAt(p.x, p.y)}); })()""")
        print('over', r)
        for i in range(40):
            await pg.wait_for_timeout(500)
            if await E("__flight.st === 'off'"): break
            await E("if (__flight.st === 'down') __flight.h = Math.min(__flight.h, __flight.land + 0.5)")
        print(await E("JSON.stringify({st: __flight.st, x: game.player.x, y: game.player.y, z: game.player.z, perch: game.world.perchAt(game.player.x, game.player.y), flying: game.player.flying, toasts: game.ui.toasts.map(t => t.text)})"))
        # can he walk normally afterwards?
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(500)
        print(await E("JSON.stringify({x: game.player.x, y: game.player.y, z: game.player.z})"), errs[:3])
        await b.close()
asyncio.run(main())
