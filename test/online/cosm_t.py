import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        E = lambda js: pg.evaluate(js)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(3500)
        print('in film', await E("!!game.cine"), await E("game.cine && game.cine.t"))
        await pg.keyboard.press('Enter'); await pg.wait_for_timeout(1500)
        print('after ENTER', await E("!!game.cine"), await E("game.ui.say && game.ui.say.text"))
        for i in range(20):
            if not await E("game.busy"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(250)
        await E("void (game.save.time = 13*60, game.warp('xaravgi', 4, 16, 'up'))"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/130_cosmicon.png')
        await b.close()
asyncio.run(main())
