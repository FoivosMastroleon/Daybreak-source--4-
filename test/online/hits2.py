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
        await E("void (game.loadMap('xaravgi', 20, 7, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        await E("void game.runScript(async () => { await game.startBattle([['cop', 3]], 'TEST', 0); })"); await pg.wait_for_timeout(2500)
        h0 = await E("game.brawl.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai').f.hp")
        for k in range(26):
            await pg.wait_for_timeout(1000)
            print(await E("JSON.stringify(game.brawl.bodies.map(b => [b.side, Math.round(b.x*10)/10, Math.round(b.y*10)/10, b.state, b.dir, b.f.hp, Math.round(b.cd*100)/100]))"))
        h1 = await E("game.brawl ? game.brawl.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai').f.hp : -1")
        res = ('player hp', h0, '->', h1)
        print(res)
        await b.close()
asyncio.run(main())
