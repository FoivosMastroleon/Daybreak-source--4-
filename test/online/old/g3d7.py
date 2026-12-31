import asyncio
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
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        # decor + roaming on the square
        await E("void (game.save.time = 10*60, game.loadMap('xaravgi', 27, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(3000)
        await pg.screenshot(path=O + '60_decor_a.png')
        await E("void (game.save.time = 21.5*60)"); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '60n_decor_night.png'); await E("void (game.save.time = 10*60)")
        a = await E("game.world.ents.filter(e => e.id.startsWith('ped')).map(e => [e.x, e.y])")
        await E("void (game.loadMap('xaravgi', 9, 26, 'down'), game.fade = 0)"); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '61_decor_b.png')
        await E("void (game.loadMap('kritisSt', 10, 9, 'down'), game.fade = 0)"); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '62_decor_c.png')
        # mission intro (kiosk owner nearby as the 'giver')
        await E("void (game.set('beatBabis'), game.set('beatFotis'), game.save.time = 18*60)")
        k = await E("(() => { const e = game.maps.xaravgi.npcs.find(e => e.id === 'kioskman'); return [e.x, e.y, e.dir]; })()"); print('kiosk', k)
        await E(f"void (game.loadMap('xaravgi', {k[0]}, {k[1]+1}, 'up'), game.fade = 0)"); await pg.wait_for_timeout(2500)
        await E("void game.objective('Collect Gioni\\'s \"rent\": the kiosk, the souvlaki shop (north of Evripidou St) and the cafe at the south end.')")
        await pg.wait_for_timeout(2600); await pg.screenshot(path=O + '63_intro_giver.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(3500); await pg.screenshot(path=O + '64_intro_portrait.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(3500); await pg.screenshot(path=O + '64b_intro_portrait.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(5500); await pg.screenshot(path=O + '65_intro_player.png')
        await pg.wait_for_timeout(3000); print('cine after', await E("!!game.cine"), await E("game.flag('mi_rent')"))
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
