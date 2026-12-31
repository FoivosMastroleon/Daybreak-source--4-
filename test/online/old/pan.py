import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { game.loadMap('panorama', 30, 20, 'down'); const w = game.world, m = w.def, o = [];
          const objAt = {}; for (const q of m.objs) { const z = objSizeOf(q); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) objAt[(q.x+i)+','+(q.y+j)] = q.t; }
          function objSizeOf(q) { return { w: q.w || ({kiosk:2,busstop:2,car:1}[q.t] || 1), h: q.h || 1 }; }
          for (let y = 0; y < m.h; y++) { let r = (y < 10 ? ' ' : '') + y + ' '; for (let x = 0; x < m.w; x++) { const t = objAt[x+','+y]; const n = w.ents.find(e => e.x === x && e.y === y && !e.hidden);
            r += n ? '@' : t === 'railing' ? '+' : t === 'gate' ? 'G' : t === 'busstop' ? 'B' : t === 'streetsign' ? 'S' : t === 'barrier' ? '=' : t ? 'o' : m.blds.some(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h) ? '#' : m.ground[y][x]; } o.push(r); }
          o.push(JSON.stringify(m.hills)); o.push(JSON.stringify(m.warps.filter(q => !game.maps[q.to].indoor).map(q => [q.x,q.y,q.to]))); return o.join('\\n'); })()"""))
        await b.close()
asyncio.run(main())
