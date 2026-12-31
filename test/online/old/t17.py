import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(130)
        await pg.evaluate("void (game.save.time = 11*60, game.loadMap('xaravgi', 30, 30, 'down'))")
        await pg.wait_for_timeout(7000)
        await pg.screenshot(path='shots/72_arrow_edge.png')
        await pg.evaluate("void (game.loadMap('xaravgi', 7, 16, 'up'))")
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/73_marker_door.png')
        await b.close()
asyncio.run(main())
