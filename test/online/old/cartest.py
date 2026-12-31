import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        cars = await E("JSON.stringify(game.world.vehicles.filter(v => v.kind === 'car').map(v => [Math.round(v.x), Math.round(v.y), Math.round(v.ang * 100) / 100]))")
        print('cars', cars)
        # for each of the first 3 cars: approach from each side, record the closest reachable tile distance to the car outline
        res = await E("""(() => { const w = game.world, out = [];
          for (const v of w.vehicles.filter(v => v.kind === 'car').slice(0, 6)) {
            const tx = Math.floor(v.x / 16), ty = Math.floor(v.y / 16), row = [];
            for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
              let k = 0; while (k < 4 && w.blocked(tx + dx * k, ty + dy * k)) k++;
              const cx = (tx + dx * k) * 16 + 8, cy = (ty + dy * k) * 16 + 8;
              // distance from that tile's centre to the car's outline (oriented)
              const c = Math.cos(v.ang), s = Math.sin(v.ang), lx = Math.abs((cx - v.x) * c + (cy - v.y) * s) - 14, ly = Math.abs(-(cx - v.x) * s + (cy - v.y) * c) - 6.5;
              row.push(k + ':' + Math.max(lx, ly).toFixed(1));
            }
            out.push(row.join(' '));
          } return out.join(' | '); })()""")
        print('closest tile (steps:gap px) per side:', res)
        # fight next to a car
        v = await E("(() => { const v = game.world.vehicles.find(v => v.kind === 'car'); return [v.x, v.y]; })()")
        await E(f"""void (() => {{ const w = game.world, v = w.vehicles.find(v => v.kind === 'car'); const tx = Math.floor(v.x / 16), ty = Math.floor(v.y / 16);
          for (const [dx, dy] of [[0,1],[0,-1],[1,0],[-1,0],[2,0],[-2,0]]) if (!w.blocked(tx + dx, ty + dy)) {{ const p = game.player; p.x = tx + dx; p.y = ty + dy; p.px = p.x * 16; p.py = p.y * 16; break; }} }})()""")
        await pg.wait_for_timeout(500)
        await E("void game.runScript(async () => { await game.startBattle([['thug', 5], ['thug', 5], ['thug', 5]], 'TEST', 0); })")
        bad = 0
        for i in range(10):
            await pg.wait_for_timeout(1000)
            n = await E("""(() => { const br = game.brawl; if (!br) return -1; let n = 0; for (const b of br.bodies) { if (b.gone) continue; for (const v of game.world.vehicles) { const c = Math.cos(v.ang), s = Math.sin(v.ang), fx = b.x, fy = b.y + 5; const lx = Math.abs((fx - v.x) * c + (fy - v.y) * s), ly = Math.abs(-(fx - v.x) * s + (fy - v.y) * c); if (lx < (v.kind === 'car' ? 13 : 8) && ly < (v.kind === 'car' ? 5.5 : 2.5)) n++; } } return n; })()""")
            bad += max(0, n)
            if i == 3: await pg.screenshot(path=O + 'carfight.png')
        print('body-in-vehicle samples:', bad)
        print('errors', errs); await b.close()
asyncio.run(main())
