import asyncio, sys
from playwright.async_api import async_playwright
VIEWS = [('xaravgi',17,14,'kiosk'),('xaravgi',18,24,'playground'),('xaravgi',6,15,'netzone'),('xaravgi',30,12,'restaurant'),('xaravgi',22,36,'south'),('panorama',20,18,'panorama'),('netcafe',6,6,'inside'),('home',4,4,'home')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/80_title.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(120)
        only = sys.argv[1:] 
        for m,x,y,n in VIEWS:
            if only and n not in only: continue
            await pg.evaluate(f"void (game.save.time = 12*60, game.loadMap('{m}', {x}, {y}, 'down'))")
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f'shots/81_{n}.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
