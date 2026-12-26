import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        r = await pg.evaluate("""(() => { const out = {};
          for (const id in game.maps) { const m = game.maps[id]; const L = m.ladders || [];
            let bad = 0; for (const l of L) { for (const w of (m.warps||[])) if (w.x === l.x && w.y === l.y) bad++; }
            out[id] = [L.length, (m.loot||[]).length, bad]; }
          const d = game.day, picks = []; for (const id in game.maps) for (const l of (game.maps[id].loot||[])) { const it = game.lootNow(l); if (it) picks.push(it.item); }
          return JSON.stringify({maps: out, todays: picks}); })()""")
        print(r); print('errors', errs); await b.close()
asyncio.run(main())
