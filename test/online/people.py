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
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        print('met after intro', await E("JSON.stringify(game.save.flags.met)"))
        await E("void (game.save.flags.met = Object.assign(game.save.flags.met || {}, { gioni: true, chelo: true, giorgio: true, morello: true, petar: true, kiosk: true, badluck: true, frank: true, paris: true, karaflodemon: true }))")
        await E("void game.runScript(() => game.openPeople())"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'pp0.png')
        for k in ['ArrowRight', 'ArrowRight']: await pg.keyboard.press(k); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(800); await pg.screenshot(path=O + 'pp1.png')
        for k in ['ArrowRight', 'ArrowDown']: await pg.keyboard.press(k); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(800); await pg.screenshot(path=O + 'pp2.png')
        for k in ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowLeft']: await pg.keyboard.press(k); await pg.wait_for_timeout(250)
        await pg.wait_for_timeout(800); await pg.screenshot(path=O + 'pp3.png')
        await pg.keyboard.press('KeyX'); await pg.wait_for_timeout(600)
        # traffic reset: shove a parked car into the road, change maps, come back
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        r = await E("""(() => { const w = game.world; const v = w.vehicles.find(v => !v.tag && v.kind === 'car'); const h = { ...v.home }; let rt = null;
          for (let y = 0; y < w.h && !rt; y++) for (let x = 0; x < w.w && !rt; x++) if (w.tile(x, y) === 'r') rt = [x, y];
          v.x = rt[0] * 16 + 8; v.y = rt[1] * 16 + 8; v.ang = 0.7; for (const c of w.cars) { c.x += 40; c.stopT = 30; }
          game.loadMap('home', 4, 6, 'up'); game.loadMap('xaravgi', 24, 24, 'down');
          return JSON.stringify([h, { x: v.x, y: v.y, ang: v.ang }, game.world.cars.slice(0, 3).map(c => [c.x === c.hx, c.y === c.hy, c.stopT])]); })()""")
        print('traffic reset:', r)
        print('errors', errs); await b.close()
asyncio.run(main())
