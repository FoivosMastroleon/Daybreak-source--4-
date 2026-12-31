import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/test3d/poses.html?' + sys.argv[1]); await pg.wait_for_function('window.__done === true', timeout=120000); await pg.wait_for_timeout(200)
        await pg.screenshot(path=sys.argv[2]); print('errors', errs[:4]); await b.close()
asyncio.run(main())
