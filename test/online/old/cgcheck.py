import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        E = pg.evaluate
        print(await E("""(() => { const out = [];
          for (const [mid, id] of [['xaravgi', 'mc1'], ['panorama', 'mc2'], ['avenue', 'mc3'], ['panorama', 'soroupisP'], ['paliatzi', 'drlove'], ['paliatzi', 'palGran'], ['paliatzi', 'marketGuy'], ['casagrande', 'nitsiokan'], ['casagrande', 'soroupisH']]) {
            game.scene = 'world'; game.loadMap(mid, 1, 1, 'down'); const w = game.world, n = w.def.npcs.find(q => q.id === id);
            const solid = w.solid[n.y * w.w + n.x], ground = w.def.ground[n.y][n.x];
            // reachable from the map's first warp?
            const W = w.w, seen = new Uint8Array(W * w.h), q = [[w.def.warps[0].x, w.def.warps[0].y]]; seen[q[0][1] * W + q[0][0]] = 1;
            while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= w.h || seen[ny * W + nx] || w.solid[ny * W + nx]) continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
            const reach = [[1,0],[-1,0],[0,1],[0,-1]].some(([dx, dy]) => seen[(n.y + dy) * W + n.x + dx]);
            out.push(`${mid}/${id} @${n.x},${n.y} ground=${ground} solid=${solid} reachable=${reach}`);
          }
          out.push('paliatzi warps: ' + JSON.stringify(game.maps.paliatzi.warps.map(w => [w.x, w.y, w.to, w.tx, w.ty])));
          out.push('petarSt east warps: ' + JSON.stringify(game.maps.petarSt.warps.filter(w => w.to === 'paliatzi').map(w => [w.x, w.y, w.tx, w.ty])));
          out.push('signs moved: ' + JSON.stringify(globalThis.__signsMoved));
          return out.join('\\n'); })()"""))
        print('errors', errs); await b.close()
asyncio.run(main())
