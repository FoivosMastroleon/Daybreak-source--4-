import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        print(await pg.evaluate("Object.entries(game.maps).filter(([k,m]) => !m.indoor).map(([k,m]) => k + ' ' + m.w + 'x' + m.h + ' blds=' + m.blds.length + ' ' + m.blds.map(b => (b.id||'?') + ':' + b.kind + ':' + b.w + 'x' + b.h + '@' + b.x + ',' + b.y + 'f' + (b.facade ?? '')).join(' ')).join('\\n')"))
        await b.close()
asyncio.run(main())
