import asyncio, base64
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        sets = [{'outfit': 'helmet'}, {'acc': 'sailorhat'}, {'acc': 'frankshades', 'outfit': 'tracksuit'}, {'acc': 'belt', 'outfit': 'leather', 'shoes': 'boots'},
                {'acc': 'gloves', 'shoes': 'sneakers'}, {'acc': 'dolphin', 'outfit': 'cghood'}, {'acc': 'pharaoh', 'outfit': 'tiedye'}, {'acc': 'gasmask', 'outfit': 'crewhood'},
                {'acc': 'balaclava'}, {'acc': 'rave', 'outfit': 'hoodie'}]
        import json
        for i, st in enumerate(sets):
            d = await E(f"(() => {{ game.save.party[0].gear = {json.dumps(st)}; game.lookCache.clear(); const c = game.r3d.faceCanvas(game.playerLook(), 'pl{i}', 300, 2.2, -0.35, 0.42); return c.toDataURL(); }})()")
            open(f'{O}gr{i}.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        print(errs); await b.close()
asyncio.run(main())
