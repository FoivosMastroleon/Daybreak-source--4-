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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle(n=60):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine && !game.loading"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        print('bars', await E("JSON.stringify(game.maps.panorama.barricades.map(b => b.side + b.x0 + ',' + b.y0 + '-' + b.x1 + ',' + b.y1))"))
        # kiosk: stand out of sight first, then walk into view
        await E("void (game.save.time = 13*60, game.loadMap('panorama', 60, 8, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1500); await settle()
        await E("(() => { const p = game.player; p.x = 59; p.y = 15; p.px = 59*16; p.py = 15*16; })()")
        await pg.wait_for_timeout(3500); await pg.screenshot(path=O + 'k_watch.png')
        print('watch', await E("__gf.watch"), 'wanted', await E("game.wanted"))
        await E("__gf.watch = 0.85"); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + 'k_watch2.png')
        for i in range(60):
            if await E("game.wanted >= 2"): break
            await pg.wait_for_timeout(500)
        print('called', await E("game.wanted"), await E("game.flag('gfSnitchAt')"), await E("game.flag('gfCalls')"))
        await pg.wait_for_timeout(1200); await pg.screenshot(path=O + 'k_called.png')
        # simulate the arrest share
        await E("void (game.save.bag.coke = 2, game.save.bag.lsd = 1)")
        await E("void game.runScript(() => HOOKS_onArrest())") if False else None
        await E("void game.runScript(async () => { await window.__hooks.onArrest(game, 12); })")
        await pg.wait_for_timeout(800)
        for i in range(4): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        print('stash', await E("JSON.stringify(game.flag('gfStash'))"), await E("JSON.stringify(game.save.bag)"))
        await settle()
        # talk to giorgaras
        await E("void (game.save.wanted = 0, game.world.ents = game.world.ents.filter(e => !e.id.startsWith('cop')))")
        await E("(() => { const p = game.player; p.x = 59; p.y = 18; p.px = 59*16; p.py = 18*16; p.dir = 'right'; })()")
        await pg.wait_for_timeout(400); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'k_talk.png')
        for i in range(5): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=O + 'k_menu.png')
        await settle()
        # the hill
        await E("void (game.loadMap('panorama', 20, 15, 'up'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path=O + 'k_hill.png')
        await E("(() => { const r = window.__r3d || game.r3d; })()")
        print('errors', errs); await b.close()
asyncio.run(main())
