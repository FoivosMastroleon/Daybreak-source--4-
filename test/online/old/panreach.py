import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(); await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        E = pg.evaluate
        await E("void (game.scene = 'world', game.loadMap('panorama', 30, 20, 'down'))"); await pg.wait_for_timeout(500)
        print(await E("""(() => { const w = game.world, W = w.w, H = w.h, seen = new Uint8Array(W * H), q = [];
          const starts = w.def.warps.map(x => [x.x, x.y]); starts.push([4, 7]);
          for (const [x, y] of starts) { seen[y * W + x] = 1; q.push([x, y]); }
          while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H || seen[ny * W + nx]) continue; if (w.solid[ny * W + nx] || w.edgeBlocked(x, y, dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up')) continue; seen[ny * W + nx] = 1; q.push([nx, ny]); } }
          const bad = []; for (const n of w.def.npcs) { const ok = [[1,0],[-1,0],[0,1],[0,-1],[0,0]].some(([dx, dy]) => seen[(n.y + dy) * W + n.x + dx]); if (!ok) bad.push(n.id + '@' + n.x + ',' + n.y); }
          for (const [x, y] of [[38, 22], [23, 17], [31, 22], [45, 33]]) { const ok = [[1,0],[-1,0],[0,1],[0,-1],[0,0]].some(([dx, dy]) => seen[(y + dy) * W + x + dx]); if (!ok) bad.push('target ' + x + ',' + y); }
          let inside = 0; for (let y = 9; y < 32; y++) for (let x = 5; x < 58; x++) if (!w.solid[y * W + x] && !seen[y * W + x]) inside++;
          let cross = 0; for (const o of w.def.objs) if (o.t === 'railing') for (const sd of o.c) { const ox = o.x + (sd === 'w' ? -1 : sd === 'e' ? 1 : 0), oy = o.y + (sd === 'n' ? -1 : sd === 's' ? 1 : 0); if (!w.edgeBlocked(o.x, o.y, {n:'up',s:'down',w:'left',e:'right'}[sd]) || !w.edgeBlocked(ox, oy, {n:'down',s:'up',w:'right',e:'left'}[sd])) cross++; } let solidR = w.def.objs.filter(o => o.t === 'railing' && w.solid[o.y * W + o.x]).length; return JSON.stringify({ unreachable: bad, enclosedFreeTiles: inside, unblockedEdges: cross, solidRailingTiles: solidR }); })()"""))
        await b.close()
asyncio.run(main())
