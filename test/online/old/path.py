import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1000, 'height': 760})
        await ctx.add_init_script("try { localStorage.setItem('xaravgi-gfx', 'cur'); } catch (e) {}")
        pg = await ctx.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        print(await pg.evaluate("""(() => { game.loadMap('xaravgi', 40, 39, 'down'); const w = game.world, m = w.def;
          const wp = m.warps.filter(q => q.to === 'netcafe' || q.map === 'netcafe' || JSON.stringify(q).includes('netcafe'));
          const W = m.w || m.ground[0].length, H = m.h || m.ground.length; const seen = new Set(['40,38']); let q = [[40,38]];
          const goal = wp.map(g => g.x + ',' + g.y); let found = null;
          while (q.length && !found) { const n = []; for (const [x,y] of q) for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const k=(x+dx)+','+(y+dy); if (seen.has(k)) continue; seen.add(k); if (goal.includes(k)) { found = k; break; } if (x+dx<0||y+dy<0||x+dx>=W||y+dy>=H||w.blocked(x+dx,y+dy)) continue; n.push([x+dx,y+dy]); } q = n; }
          const lampsNear = m.objs.filter(o => o.t === 'lamp' && wp.some(g => Math.abs(g.x-o.x)<=3 && Math.abs(g.y-o.y)<=3));
          const lamps = new Set(m.objs.filter(o => o.t === 'lamp').map(o => o.x+','+o.y));
          const reach = (skipL) => { const sn = new Set(['40,38']); let qq = [[40,38]]; while (qq.length) { const n=[]; for (const [x,y] of qq) for (const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const X=x+dx,Y=y+dy,k=X+','+Y; if (sn.has(k)||X<0||Y<0||X>=W||Y>=H) continue; if (w.blocked(X,Y) && !(skipL && lamps.has(k)) && !goal.includes(k)) continue; sn.add(k); n.push([X,Y]); } qq=n; } return sn; };
          const a = reach(false), bb = reach(true);
          return JSON.stringify({wp, found, W, H, reachNo: a.size, reachSkipLamps: bb.size, goalWithLampsSkipped: goal.some(g=>bb.has(g)), wpBlocked: w.blocked(4,15), around: [[3,15],[5,15],[4,16],[4,14]].map(([x,y])=>[x,y,w.blocked(x,y),m.ground[y][x]])}); })()"""))
        await b.close()
asyncio.run(main())
