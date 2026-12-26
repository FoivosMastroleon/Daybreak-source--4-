import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("(() => { game.loadMap('avenue', 3, 8, 'left'); const w = game.world; return JSON.stringify([w.blocked(0,8), w.blocked(1,8), w.blocked(0,7), w.blocked(1,9), w.def.objs.filter(o => Math.abs(o.x) <= 1 && o.y >= 6 && o.y <= 10).map(o => [o.t, o.x, o.y])]); })()")); print(await pg.evaluate("""JSON.stringify(Object.entries(game.maps).filter(([i,m]) => !m.indoor).map(([i, m]) => [i, (m.ladders||[]).filter(l => m.objs.some(o => o.t === 'barrier' && Math.abs(o.x - l.x) <= 1 && Math.abs(o.y - l.y) <= 1)).map(l => [l.x, l.y]), (m.ladders||[]).filter(l => m.objs.some(o => (o.t === 'busstop' || o.t === 'streetsign' || o.t === 'kiosk') && Math.abs(o.x - l.x) <= 0 && Math.abs(o.y - l.y) <= 0)).map(l => [l.x, l.y])]))"""))
        await b.close()
asyncio.run(main())
