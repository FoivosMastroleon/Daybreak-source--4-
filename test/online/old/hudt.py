import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script("window.__noAdapt = true;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 15*60, game.loadMap('xaravgi', 30, 40, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.ui.toasts = [], game.ui.obj = null)"); await pg.wait_for_timeout(3500)
        await E("game.save.party[0].hp = Math.round(game.save.party[0].hp * 0.62)"); await pg.wait_for_timeout(1200)
        await pg.screenshot(path=O + 'hud1.png')
        await E("game.save.party[0].gear = Object.assign(game.save.party[0].gear || {}, {weapon: 'chain'}); game.save.party[0].hp = Math.max(1, Math.round(game.save.party[0].hp * 0.3)); game.drugT.pey = 40; game.save.wanted = 2"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=O + 'hud2.png')
        print(errs[:5]); await b.close()
asyncio.run(main())
