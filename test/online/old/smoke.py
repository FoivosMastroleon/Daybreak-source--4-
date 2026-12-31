import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':420,'height':800}, has_touch=True, is_mobile=True)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.tap('.round.a'); await pg.wait_for_timeout(600)
        for i in range(10): await pg.tap('.round.a'); await pg.wait_for_timeout(250)
        await pg.screenshot(path='shots/30_mobile.png')
        print('errors', errs, await pg.evaluate("game.scene"))
        await b.close()
asyncio.run(main())
