import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { game.loadMap('xaravgi', 22, 20, 'down'); const w = game.world, o = [];
          for (let y = 8; y <= 15; y++) { let r = ''; for (let x = 12; x <= 26; x++) { const v = w.vehicles.find(v => Math.floor(v.x/16) === x && Math.floor(v.y/16) === y); r += v ? 'V' : w.solid[y*w.w+x] ? '#' : w.blocked(x, y) ? 'x' : '.'; } o.push(y + ' ' + r); }
          o.push(JSON.stringify(w.vehicles.filter(v => v.x < 30*16 && v.y < 16*16).map(v => [v.kind, v.x, v.y, Math.round(v.ang*100)/100])));
          o.push(JSON.stringify(game.maps.xaravgi.objs.filter(q => q.t === 'laptop'))); return o.join('\\n'); })()"""))
        await b.close()
asyncio.run(main())
