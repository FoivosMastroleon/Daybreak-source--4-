import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(120)
        await pg.evaluate("void (game.save.time = 12*60, game.loadMap('xaravgi', 22, 10, 'right'))"); await pg.wait_for_timeout(800)
        print('vehicles', await pg.evaluate("game.world.vehicles.map(v=>[v.kind,Math.round(v.x),Math.round(v.y),v.tag||''])"))
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/90_steal.png')
        for i in range(12):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(250)
        print('driving', await pg.evaluate("!!game.drive"), 'wanted', await pg.evaluate("game.wanted"))
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k)
        await pg.evaluate("void (game.drive.x = 9*16+16, game.drive.y = 44*16, game.drive.ang = Math.PI/2)")
        await hold('ArrowDown', 2500); await pg.wait_for_timeout(1200)
        print('after south exit', await pg.evaluate("[game.save.map, !!game.drive, game.drive && Math.round(game.drive.x), game.drive && Math.round(game.drive.y)]"))
        await hold('ArrowDown', 500); await hold('ArrowRight', 400)
        await pg.evaluate("void (game.drive.x = 30*16, game.drive.y = 13*16+8, game.drive.ang = 0)")
        await hold('ArrowRight', 1500)
        await pg.screenshot(path='shots/92_avenue.png')
        await pg.evaluate("void (game.drive.x = 55*16, game.drive.y = 12*16+8, game.drive.ang = 0)")
        await hold('ArrowRight', 1800); await pg.wait_for_timeout(1200)
        print('after east exit', await pg.evaluate("[game.save.map, !!game.drive, game.drive && Math.round(game.drive.x), game.drive && Math.round(game.drive.y)]"))
        await pg.screenshot(path='shots/94_panorama_car.png')
        await hold('KeyX', 800); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        print('exited', await pg.evaluate("!game.drive"), await pg.evaluate("[game.player.x, game.player.y]"))
        await pg.screenshot(path='shots/93_exit.png')
        print(errs)
        await b.close()
asyncio.run(main())
