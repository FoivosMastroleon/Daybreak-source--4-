import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
mode = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script(f"try {{ localStorage.setItem('xaravgi-gfx', '{mode}'); }} catch (e) {{}} window.__noAdapt = true;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        t0 = await E("performance.now()")
        await E("void game.runScript(() => game.say('Listen up, Marmito. This one matters.', 'Gioni'))"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + f'pt_{mode}_0.png'); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(800)
        await E("void game.runScript(() => game.say('Mmmmmh. I see you.', 'Giorgaras'))"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + f'pt_{mode}_1.png'); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(800)
        # people menu with a few met
        await E("void (game.save.flags.met = { marmito: true, gioni: true, giorgio: true, chelo: true, petar: true, drlove: true, giorgaras: true, ferip: true, arman: true, kiosk: true })")
        await E("void game.runScript(() => game.openPeople())"); await pg.wait_for_timeout(4000)
        await pg.screenshot(path=O + f'pt_{mode}_2.png')
        print(mode, errs[:2]); await b.close()
asyncio.run(main())
