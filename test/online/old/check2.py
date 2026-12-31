import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); logs = []; pg.on('console', lambda m: logs.append(m.text))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        print('signs moved:', await pg.evaluate("JSON.stringify(globalThis.__signsMoved)"))
        print([l for l in logs if 'gap' in l])
        print(await pg.evaluate("""(() => { const m = game.maps.panorama; const r = m.objs.filter(o => o.t === 'railing'); const corners = r.filter(o => o.c.length > 1).map(o => o.x + ',' + o.y + ':' + o.c); return r.length + ' railings; corners ' + corners.join(' '); })()"""))
        await b.close()
asyncio.run(main())
