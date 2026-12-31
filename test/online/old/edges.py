import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        r = await pg.evaluate("""(() => { const out = [];
          for (const id in game.maps) { const m = game.maps[id]; if (m.indoor) continue;
            const W = m.w, H = m.h, wp = new Set(m.warps.map(w => w.x + ',' + w.y));
            const runs = []; 
            const scan = (side, pts) => { let cur = null; for (const [x, y] of pts) { const g = m.ground[y][x]; const open = g !== 'X' && g !== 'W' && !m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h);
                const k = open ? (wp.has(x + ',' + y) ? 'W' : g) : '#'; if (!cur || cur.k !== k) { cur = { side, k, a: side === 'L' || side === 'R' ? y : x, n: 0 }; runs.push(cur); } cur.n++; } };
            scan('T', [...Array(W).keys()].map(x => [x, 0])); scan('B', [...Array(W).keys()].map(x => [x, H - 1]));
            scan('L', [...Array(H).keys()].map(y => [0, y])); scan('R', [...Array(H).keys()].map(y => [W - 1, y]));
            out.push(id + ' ' + W + 'x' + H + ': ' + runs.filter(r => r.k !== '#').map(r => r.side + r.a + '+' + r.n + r.k).join(' ')); }
          return out.join('\\n'); })()""")
        print(r); await b.close()
asyncio.run(main())
