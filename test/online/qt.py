import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        sv = open('/home/claude/bot_save.json').read()
        await pg.evaluate(f"void game.resume({sv})"); await pg.wait_for_timeout(800)
        print(await pg.evaluate("JSON.stringify([game.guideTile(), game.__lastTarget, HOOKS_main = null])"))
        print(await pg.evaluate("(() => { const t = []; return JSON.stringify([game.guideOverride ? 'override' : 'none', game.flag('activeJob'), game.chase ? 'chase' : '']); })()"))
        await b.close()
asyncio.run(main())
