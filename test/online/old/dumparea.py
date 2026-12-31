import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        m, cx, cy = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
        r = await pg.evaluate(f"""(() => {{ game.loadMap('{m}', {cx}, {cy}, 'down'); const w = game.world; const lines = [];
          for (let y = {cy} - 7; y <= {cy} + 7; y++) {{ let s = String(y).padStart(3) + ' '; for (let x = {cx} - 14; x <= {cx} + 14; x++) {{ const o = w.def.objs.find(o => {{ const z = {{w: o.w||1, h: o.h||1}}; return x >= o.x && x < o.x + z.w && y >= o.y && y < o.y + z.h; }}); const wp = w.def.warps.some(q => q.x === x && q.y === y); const e = w.ents.find(e => e.x === x && e.y === y);
            s += (x === {cx} && y === {cy}) ? '@' : e ? 'e' : wp ? '>' : o ? o.t[0].toUpperCase() : w.solid[y*w.w+x] ? '#' : (w.def.ground[y] && w.def.ground[y][x]) || ' '; }} lines.push(s); }}
          return lines.join('\\n'); }})()""")
        print(r); await b.close()
asyncio.run(main())
