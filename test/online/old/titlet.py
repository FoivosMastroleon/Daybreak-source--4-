import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/t1.png')
        await pg.evaluate("game.persist()"); await pg.reload(); await pg.wait_for_timeout(4500)
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/t2.png')
        await b.close()
asyncio.run(main())
