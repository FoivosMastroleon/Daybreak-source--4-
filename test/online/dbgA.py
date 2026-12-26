import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        print(await E("JSON.stringify({map: game.save.map, cine: !!game.cine, scene: game.scene, busy: game.busy, fade: game.fade, veh: game.world.vehicles.map(v => v.tag || v.kind), tick: String(HOOKS_dbg)})").catch(lambda e: None) if False else None)
        print(await E("JSON.stringify({map: game.save.map, cine: !!game.cine, scene: game.scene, busy: game.busy, fade: game.fade, ui: game.ui.active, veh: game.world.vehicles.map(v => v.tag || v.kind)})"))
        print(errs); await b.close()
asyncio.run(main())
