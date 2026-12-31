import asyncio, base64
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        E = pg.evaluate
        async def settle():
            for i in range(60):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await settle()
        d = await E("game.faceCache.clear(), game.r3d.faces.clear(), game.faceOf('MARMITO').toDataURL()")
        open(O + 'b0_face.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        await E("void (game.save.time = 13*60, game.loadMap('home', 6, 6, 'up'), game.fade = 0, game.fadeTarget = 0, game.save.bag.kalizoap = 2)"); await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'b1_home.png')
        await E("void (game.loadMap('home', 2, 5, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(900); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2300)
        await pg.screenshot(path=O + 'b2_exhale.png')
        await settle(); await pg.wait_for_timeout(5000); await pg.screenshot(path=O + 'b3_high_home.png')
        print(await E("Object.entries(game.worlds).map(([k, w]) => k + ':' + w.ents.filter(e => !e.def).map(e => e.id).join(',')).join(' | ')"))
        print(await E("(() => { try { game.loadMap('xaravgi', 24, 24, 'down'); game.fade = 0; game.fadeTarget = 0; return 'ok' } catch (e) { return e.stack } })()")); await pg.wait_for_timeout(2500)
        await pg.keyboard.down('ArrowDown'); await pg.wait_for_timeout(900); await pg.keyboard.up('ArrowDown'); await pg.wait_for_timeout(400)
        await pg.screenshot(path=O + 'b4_high_out.png')
        await E("void (game.zoapT = 0)"); await pg.wait_for_timeout(1500)
        # crowd: line up the passers-by next to Marmito
        await E("""void (() => { const p = game.player; let i = 0; for (const e of game.world.ents) { if (!e.def || !e.def.roam) continue; e.roam = undefined; e.busy = true; e.x = p.x - 3 + (i % 6); e.y = p.y + 2 + Math.floor(i / 6); e.px = e.x * 16; e.py = e.y * 16; e.dir = 'down'; i++; } })()""")
        await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'b5_crowd.png')
        await E("void game.runScript(() => game.smokeZoap(false))"); await pg.wait_for_timeout(1400); await pg.screenshot(path=O + 'b6_joint.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
