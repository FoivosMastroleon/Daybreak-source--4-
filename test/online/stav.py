import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { const sx = RM.x('avenue', 15), sy = RM.y('avenue', 23); game.loadMap('avenue', sx, sy + 2, 'up'); const w = game.world, m = w.def, o = [];
          const objAt = {}; for (const q of m.objs) { const z = objSz(q); for (let j = 0; j < z.h; j++) for (let i = 0; i < z.w; i++) objAt[(q.x+i)+','+(q.y+j)] = q.t; }
          function objSz(q) { return { w: q.w || 1, h: q.h || 1 }; }
          o.push('stavros at ' + sx + ',' + sy);
          for (let y = sy - 8; y <= Math.min(m.h - 1, sy + 4); y++) { let r = (y < 10 ? ' ' : '') + y + ' '; for (let x = sx - 12; x <= sx + 12; x++) {
            const v = w.vehicles.find(v => Math.floor(v.x/16) === x && Math.floor(v.y/16) === y); const t = objAt[x+','+y], e = w.ents.find(e => e.x === x && e.y === y && !e.hidden);
            const bl = w.blocked(x, y); const inB = m.blds.some(b => x >= b.x && x < b.x+b.w && y >= b.y && y < b.y+b.h);
            r += e ? '@' : v ? 'V' : inB ? '#' : t ? (bl ? t[0].toUpperCase() : t[0]) : bl ? 'X' : m.ground[y][x]; } o.push(r); }
          o.push(JSON.stringify(w.vehicles.filter(v => Math.abs(v.x/16 - sx) < 14 && Math.abs(v.y/16 - sy) < 10).map(v => [v.kind, v.tag, Math.round(v.x), Math.round(v.y), Math.round(v.ang*100)/100])));
          o.push(JSON.stringify(m.objs.filter(q => Math.abs(q.x - sx) < 14 && Math.abs(q.y - sy) < 10).map(q => [q.t, q.x, q.y, q.w, q.h, q.v])));
          return o.join('\\n'); })()"""))
        await b.close()
asyncio.run(main())
