import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        print(await pg.evaluate("""(() => { const m = game.maps.panorama, g = m.ground.map(r => r.slice()); 
          for (const b of m.blds) for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) g[b.y + j][b.x + i] = 'B';
          for (const o of m.objs) { if (g[o.y] && g[o.y][o.x]) g[o.y][o.x] = ({tree:'T',pine:'T',orange:'T',cypress:'T',bench:'b',lamp:'l',bin:'u',bush:'*',hedge:'H',fence:'F',car:'C',statue:'S',cafetable:'c',busstop:'Y',kiosk:'K',ladder:'L'})[o.t] || 'o'; }
          for (const n of m.npcs) if (g[n.y]) g[n.y][n.x] = '@';
          for (const w of m.warps) if (g[w.y]) g[w.y][w.x] = 'W';
          return g.map((r, y) => String(y).padStart(2) + ' ' + r.join('')).join('\\n'); })()"""))
        print(await pg.evaluate("JSON.stringify(game.maps.panorama.roads)"))
        await b.close()
asyncio.run(main())
