import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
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
        await E("void (game.save.time = 16*60, game.loadMap('xaravgi', 26, 22, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2000)
        await E("void game.runScript(() => game.startBattle([['goon', 5], ['junkie', 5], ['gambler', 5]]))")
        await pg.wait_for_timeout(5000)
        await E("(() => { const br = game.brawl, p = br.bodies[0]; br.bodies.filter(b => b.side === 'foe').forEach((b, i) => { b.x = p.x + 20 + i * 18; b.y = p.y + (i - 1) * 10; }); p.dir = 'right'; })()")
        await pg.wait_for_timeout(1200); await pg.screenshot(path=O + '40_brawl_wide.png')
        for i in range(3):
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(140); await pg.screenshot(path=O + f'41_punch{i}.png'); await pg.wait_for_timeout(150)
        await pg.keyboard.press('KeyC'); await pg.wait_for_timeout(200); await pg.screenshot(path=O + '42_special.png')
        await E("void (game.brawl.bodies.filter(b=>b.side==='foe')[0].state = 'down', game.brawl.bodies.filter(b=>b.side==='foe')[0].t = 0)"); await pg.wait_for_timeout(450); await pg.screenshot(path=O + '43_down.png')
        print(await E("game.brawl ? game.brawl.bodies.map(b => [b.name, b.state, b.combo, Math.round(b.f.hp)]) : null"))
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
