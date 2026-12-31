import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
tag = sys.argv[1]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space')
        for i in range(4):
            await pg.wait_for_timeout(2600 if i == 0 else 2400); await pg.screenshot(path=O + f'in_{tag}{i}.png')
            if i == 2: await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.keyboard.press('KeyZ')
        await b.close()
asyncio.run(main())
