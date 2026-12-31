import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1000, 'height': 760})
        await ctx.add_init_script("try { localStorage.setItem('xaravgi-gfx', 'cur'); } catch (e) {}")
        pg = await ctx.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { game.loadMap('xaravgi', 40, 39, 'down'); const w = game.world, m = w.def, o = [];
          for (let y = 34; y <= 46; y++) { let r = y + ' '; for (let x = 30; x <= 50; x++) { const ob = m.objs.find(q => { const z = objSize(q); return x >= q.x && x < q.x + z.w && y >= q.y && y < q.y + z.h; }); const wp = m.warps.find(q => q.x === x && q.y === y);
            r += (x === 40 && y === 38) ? '@' : wp ? 'W' : m.blds.some(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h) ? '#' : ob ? (ob.t === 'lamp' ? 'L' : w.blocked(x,y) ? ob.t[0].toUpperCase() : ob.t[0]) : w.blocked(x, y) ? 'x' : m.ground[y][x]; } o.push(r); }
          return o.join('\\n'); })()"""))
        await b.close()
asyncio.run(main())
