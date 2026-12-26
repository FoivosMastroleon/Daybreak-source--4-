import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { const out = [];
          for (const [id, m] of Object.entries(game.maps)) { if (m.indoor) continue;
            game.loadMap(id, 1, 1, 'down'); const w = game.world; const bad = [];
            for (let y = 0; y < w.h; y++) for (let x = 0; x < w.w; x++) {
              if (!w.blocked(x, y)) continue;
              if ('XW'.includes(m.ground[y][x])) continue;
              if (m.blds.some(b => x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h)) continue;
              if (w.ents.some(e => !e.hidden && e.x === x && e.y === y)) continue;
              if (w.activeCars().some(c => x * 16 < c.x + c.w && x * 16 + 16 > c.x && y * 16 < c.y + c.h && y * 16 + 16 > c.y)) continue;
              const ob = m.objs.find(o => { const z = objSize(o); return x >= o.x && x < o.x + z.w && y >= o.y && y < o.y + z.h; });
              if (ob) continue;
              const veh = w.vehicles.find(v => Math.abs(v.x - (x*16+8)) < 22 && Math.abs(v.y - (y*16+8)) < 22);
              bad.push(x + ',' + y + (veh ? '(near ' + veh.kind + ' ' + Math.round(veh.x) + ',' + Math.round(veh.y) + ' ' + Math.round(veh.ang*100)/100 + ')' : '') + (ob ? '[' + ob.t + ']' : ''));
            }
            out.push(id + ': ' + bad.length + ' ' + bad.slice(0, 30).join(' '));
          } return out.join('\\n'); })()"""))
        await b.close()
asyncio.run(main())
