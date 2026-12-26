import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        d = await E("JSON.stringify(game.maps.xaravgi.blds.find(b => b.id === 'cafe'))"); print(d)
        await E("void (game.save.time = 13*60, (() => { const b = game.maps.xaravgi.blds.find(b => b.id === 'cafe'); game.loadMap('xaravgi', b.x + b.door, b.y + b.h + 2, 'up'); })(), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(3000)
        for i in range(30):
            if await E("!game.busy && !game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/cs_front.png')
        await b.close()
asyncio.run(main())
