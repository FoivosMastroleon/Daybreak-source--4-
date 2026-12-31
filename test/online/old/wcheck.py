import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page()
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        r = await pg.evaluate("""(() => {
          const m = game.maps.avenue, T = 16, RM = window.RM, g = (x, y) => m.ground[Math.floor(y / T)][Math.floor(x / T)];
          const pts = [[20*T, 13*T+8],[38*T,13*T+8],[55*T,13*T+8],[57*T,12*T],[54*T,10*T+8],[4*T,10*T+8],[2.5*T,12*T],[6*T,13*T+8],[4*T,13*T+8],[4*T,12*T+4],[52*T,14*T+6],[14*T,5*T],[14*T,9*T+8],[28*T,20.5*T],[55*T+8,9*T+8],[15*T+16,14*T+8]];
          const out = pts.map(([x, y]) => { const nx = RM.px('avenue', x), ny = RM.py('avenue', y); return g(nx, ny) + '@' + Math.floor(nx/T) + ',' + Math.floor(ny/T); });
          const lanes = m.carLanes.map(l => l.dir + l.at + ':' + l.start);
          const roads = m.roads.map(r => [r.x, r.y, r.w, r.h, r.dir].join(','));
          const xa = game.maps.xaravgi; const xl = xa.carLanes.map(l => l.dir + l.at);
          return { out, lanes, roads, w: m.w, h: m.h, xl, xroads: xa.roads.map(r => [r.x, r.y, r.w, r.h, r.dir].join(',')), warps: xa.warps.filter(w => w.to === 'avenue').map(w => [w.x, w.y, w.tx, w.ty]) };
        })()""")
        for k, v in r.items(): print(k, v)
        print('errors', errs); await b.close()
asyncio.run(main())
