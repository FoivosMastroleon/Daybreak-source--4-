import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(110)
        E = pg.evaluate
        st = lambda: E("[Math.round(game.drive.x), Math.round(game.drive.y), Math.round(game.drive.speed), Math.round(game.drive.ang*57.3)]")
        await E("void (game.save.time = 12*60, game.loadMap('avenue', 30, 8, 'down'))"); await pg.wait_for_timeout(500)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        for i in range(10):
            if not await E("game.busy || game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(250)
        await E("void (game.save.wanted = 0, game.world.cars = [], game.drive.x = 20*16, game.drive.y = 13*16+8, game.drive.ang = 0)")
        async def hold(keys, ms):
            for k in keys: await pg.keyboard.down(k)
            await pg.wait_for_timeout(ms)
            for k in keys: await pg.keyboard.up(k)
        print('start', await st())
        await hold(['ArrowUp'], 1500); print('gas 1.5s', await st())
        await hold(['ArrowUp', 'ArrowLeft'], 500); print('gas+left 0.5s', await st())
        await hold(['ArrowUp'], 900); print('lane assist', await st())
        await hold(['ArrowDown'], 1300); print('brake', await st())
        await hold(['ArrowDown'], 1500); print('reverse', await st())
        await hold(['ArrowDown', 'ArrowRight'], 800); print('reverse+right', await st())
        await pg.screenshot(path='shots/100_drive.png')
        print(errs)
        await b.close()
asyncio.run(main())
