import asyncio, sys
from playwright.async_api import async_playwright
gl = sys.argv[1] if len(sys.argv) > 1 else '2d'
ARGS = ['--no-sandbox'] + (['--disable-webgl'] if gl == '2d' else ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        logs = []; pg.on('pageerror', lambda e: logs.append('ERR ' + str(e))); pg.on('console', lambda m: logs.append(m.type + ' ' + m.text))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.set('ch1Done'), game.loadMap('home', 1, 2, 'left'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1000)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(800)
        print(await E("JSON.stringify([game.busy, game.ui.active, game.fade])"))
        await pg.keyboard.press('KeyZ'); 
        for i in range(40):
            await pg.wait_for_timeout(500)
            if i % 3 == 2: await pg.keyboard.press('KeyZ')
            print(i, await E("JSON.stringify([game.busy, game.ui.active, game.fade, game.fadeTarget, game.ui.say && game.ui.say.text.slice(0,40), !!game.cine, game.pendingIntro && 1, game.save.map, game.fadeTarget, !!game.fadeRes, game.waiters.length])"))
        print([l for l in logs if 'agent' not in l][:10]); await b.close()
asyncio.run(main())
