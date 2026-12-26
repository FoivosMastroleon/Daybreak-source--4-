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
        await E("void (game.save.time = 13*60, game.loadMap('panorama', 59, 15, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2000)
        print(await E("JSON.stringify({ents: game.world.ents.filter(e => /giorg|ferip/.test(e.id)).map(e => [e.id, e.x, e.y, e.hidden]), npcs: game.maps.panorama.npcs.filter(n => /giorg|ferip/.test(n.id)), busy: game.busy, hiding: game.hiding, hidden: game.player.hidden, scene: game.scene, cine: !!game.cine, drive: !!game.drive, w: __gf.watch, fade: game.fade, ui: game.ui.active})"))
        print(errs); await b.close()
asyncio.run(main())
