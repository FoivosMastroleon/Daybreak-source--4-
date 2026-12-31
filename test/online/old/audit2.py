import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { const out = {};
          for (const [id, m] of Object.entries(game.maps)) { if (m.indoor) continue; for (const o of m.objs) { const z = objSize(o); if ((o.w || o.h) && (z.w > 1 || z.h > 1)) { const k = o.t + ' ' + z.w + 'x' + z.h; out[k] = (out[k] || []).concat(id + ':' + o.x + ',' + o.y); } } }
          return JSON.stringify(out); })()"""))
        await b.close()
asyncio.run(main())
