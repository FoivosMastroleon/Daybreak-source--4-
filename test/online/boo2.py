import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script("window.__noAdapt = true; 0")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        for k in 'BOO': await pg.keyboard.press('Key' + k); await pg.wait_for_timeout(80)
        await pg.wait_for_timeout(4000)
        await E("game.ui.say = null; game.r3d.trip.uniforms.bt.value = 1; __bad.hand = 99; __bad.spawn = 99; __bad.things = [0,1,2,3].map((sd, i) => ({k:'hands', x:0, y:0, t: 2.4, life: 99, seed: 10 + i * 7, side: sd, n: 5 + (i % 2) * 2}))")
        await pg.wait_for_timeout(700)
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/hands_all.png')
        print(await E("JSON.stringify({on: __bad.on, k: game.badK, lsd: game.drugT.lsd, toasts: game.ui.toasts.map(t => t.text)})"), errs[:3])
        await b.close()
asyncio.run(main())
