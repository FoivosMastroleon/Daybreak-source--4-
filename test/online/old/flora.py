import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script("window.__noAdapt = true;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') and 'GPU stall' not in m.text else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        print(await E("JSON.stringify(Object.fromEntries(Object.entries(game.maps).filter(([i, m]) => !m.indoor).map(([i, m]) => [i, m.objs.filter(o => o.t === 'lamp').length])))"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        shots = [('panorama', 24, 17, 22*60, 'fl_park'), ('xaravgi', 30, 40, 22*60, 'fl_night'), ('avenue', 30, 12, 22*60, 'fl_night2')]
        for m, x, y, t, nm in shots:
            await E(f"void (game.save.time = {t}, game.loadMap('{m}', {x}, {y}, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(5000)
            await pg.screenshot(path=O + nm + '.png')
        print(errs[:4]); await b.close()
asyncio.run(main())
