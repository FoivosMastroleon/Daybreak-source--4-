import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(110)
        await pg.evaluate("void (['ch1Done','ch2Start','ch3Start','momCar','momCarDone'].forEach(k=>game.set(k)), game.save.time = 12*60, game.ui.obj = null, game.loadMap('avenue', 24, 15, 'down'))")
        await pg.wait_for_timeout(1200); await pg.screenshot(path='shots/99_chopshop.png')
        await pg.evaluate("void game.loadMap('avenue', 15, 7, 'down')"); await pg.wait_for_timeout(900); await pg.screenshot(path='shots/99_gas.png')
        await pg.evaluate("void (game.set('job_dog','active'), game.set('job_races','done'), game.set('activeJob','dog'), game.runScript(() => SCRIPTS_PROXY()))") if False else None
        await pg.evaluate("void (game.set('job_dog','active'), game.set('job_races','done'), game.set('activeJob','dog'))")
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(300)
        await pg.evaluate("void (game.ui.choice.idx = 2)"); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/96_jobs.png')
        await b.close()
asyncio.run(main())
