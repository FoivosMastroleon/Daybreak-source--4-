import asyncio, sys, time, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/maps/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        spots = await E("""(() => { const out = []; for (const id in game.maps) { let s = null; for (const m in game.maps) for (const w of game.maps[m].warps) if (w.to === id && !s) s = [w.tx, w.ty]; const d = game.maps[id]; if (!s) s = [Math.floor(d.w/2), Math.floor(d.h/2)]; out.push([id, s[0], s[1], d.w, d.h]); } return out; })()""")
        only = sys.argv[1:] 
        for id, x, y, w, h in spots:
            if only and id not in only: continue
            try:
                await E(f"void (game.save.time = 13*60, game.ui.say = null, game.loadMap('{id}', {x}, {y}, 'up'), game.fade = 0)")
                await pg.wait_for_timeout(4500)
                await pg.screenshot(path=O + f'{id}.png'); print(id, w, h, 'ok')
            except Exception as ex: print(id, 'fail', ex)
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
