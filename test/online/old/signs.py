import asyncio, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        sg = json.loads(await E("JSON.stringify(Object.entries(game.maps).filter(([i,m]) => !m.indoor).flatMap(([i, m]) => m.objs.filter(o => o.t === 'streetsign').map(o => [i, o.x, o.y, o.text, o.v])))"))
        print(len(sg)); print(sg)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        for k, s in enumerate(sg[:12]):
            await E(f"void (game.save.time = 13*60, game.loadMap('{s[0]}', {s[1]}, {s[2]}+2, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1300)
            await pg.screenshot(path=O + f'sg{k}.png')
        print(errs); await b.close()
asyncio.run(main())
