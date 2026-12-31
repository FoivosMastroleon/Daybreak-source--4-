import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("Object.entries(game.maps).map(([k, m]) => k + ': ' + m.npcs.map(n => n.id + (n.name ? '(' + n.name + ')' : '') + '[' + (typeof n.look === 'string' ? n.look : '?') + ']' + (n.wander ? 'w' + n.wander : '') + (n.show ? ' show=' + n.show : '') + (n.hide ? ' hide=' + n.hide : '')).join(', ')).join('\\n')")
        print(r); await b.close()
asyncio.run(main())
