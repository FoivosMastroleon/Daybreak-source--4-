import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        await pg.screenshot(path=O + 'w_title.png')
        E = pg.evaluate
        print(await E("""JSON.stringify(Object.fromEntries(Object.entries(game.maps).filter(([i, m]) => !m.indoor).map(([i, m]) => [i, { bus: m.bus, bars: (m.barricades || []).map(b => b.side + b.x0 + ',' + b.y0 + '-' + b.x1 + ',' + b.y1) }])))"""))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle(n=60):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine && !game.loading"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500); await settle()
        await pg.wait_for_timeout(3000)
        print('arman', await E("JSON.stringify((() => { const v = __arman.armanOf(game); return v && [Math.round(v.x/16), Math.round(v.y/16), v.ai.i, v.ai.wait] })())"))
        # follow arman with camera: put player near him
        await E("(() => { const v = __arman.armanOf(game); game.player.x = Math.round(v.x/16)+2; game.player.y = Math.round(v.y/16); game.player.px = game.player.x*16; game.player.py = game.player.y*16; })()")
        await pg.wait_for_timeout(1200); await pg.screenshot(path=O + 'w_arman.png')
        # wait for him to park at a stop
        for i in range(60):
            w = await E("__arman.armanOf(game).ai.wait || 0")
            if w > 2: break
            await pg.wait_for_timeout(500)
        print('arman stop wait', w, await E("JSON.stringify([Math.round(__arman.armanOf(game).x/16), Math.round(__arman.armanOf(game).y/16), __arman.armanOf(game).at])"))
        await E("(() => { const v = __arman.armanOf(game); game.player.x = Math.round((v.x-8)/16)+1; game.player.y = Math.round((v.y-8)/16); game.player.px = game.player.x*16; game.player.py = game.player.y*16; game.player.dir = 'left'; })()")
        await pg.wait_for_timeout(500); await pg.screenshot(path=O + 'w_arman2.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'w_arman3.png')
        for i in range(5): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(700)
        print('met arman', await E("game.flag('metArman')"), 'busy', await E("game.busy"))
        await settle()
        # barrier at the top of Plutonos
        await E("void (game.loadMap('xaravgi', RM.x('xaravgi', 10), 3, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500); await settle()
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowUp'); await pg.wait_for_timeout(500)
        print('at barrier', await E("JSON.stringify([game.player.x, game.player.y, game.save.map])"))
        await pg.screenshot(path=O + 'w_bar.png')
        # map tracking: open the map, pick a pin with arrows, track it
        await pg.keyboard.press('Tab'); await pg.wait_for_timeout(800)
        for k in ['ArrowRight', 'ArrowRight', 'ArrowDown']: await pg.keyboard.press(k); await pg.wait_for_timeout(250)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(600)
        await pg.screenshot(path=O + 'w_map.png')
        await pg.keyboard.press('KeyX'); await pg.wait_for_timeout(800)
        print('wp', await E("JSON.stringify(game.flag('wp'))"), 'key', await E("game.trackKey()"))
        await pg.wait_for_timeout(600); await pg.screenshot(path=O + 'w_track.png')
        # bus stop in kritisSt: menu
        bs = await E("JSON.stringify(game.maps.kritisSt.bus)")
        await E("(() => { const b = game.maps.kritisSt.bus; game.loadMap('kritisSt', b.ax, b.ay, 'down'); game.fade = 0; game.fadeTarget = 0; })()"); await pg.wait_for_timeout(1500); await settle()
        await pg.screenshot(path=O + 'w_stop.png')
        await E("void game.runScript(() => SCRIPTS_BUS(game))") if False else None
        await E("void game.runScript(() => window.__bus(game))")
        await pg.wait_for_timeout(1500); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(900); await pg.screenshot(path=O + 'w_busmenu.png')
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(200); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1000)
        for i in range(3): await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(600)
        await pg.wait_for_timeout(6000); await settle()
        print('after bus', await E("JSON.stringify([game.save.map, game.player.x, game.player.y])"))
        print('errors', errs); await b.close()
asyncio.run(main())
