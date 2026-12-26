import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
mode = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1200, 'height': 900})
        await ctx.add_init_script(f"try {{ localStorage.setItem('xaravgi-gfx', '{mode}'); }} catch (e) {{}} window.__noAdapt = true;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        w = await E("(() => { const m = game.maps.xaravgi, w = m.warps.find(q => q.to === 'home'); return [w.x, w.y]; })()")
        print('home door warp', w)
        await E(f"void (game.save.time = 13*60, game.loadMap('xaravgi', {w[0]}, {w[1]} + 2, 'up'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(5000)
        await pg.screenshot(path=O + f'door_{mode}.png')
        print(mode, errs[:4]); await b.close()
asyncio.run(main())
