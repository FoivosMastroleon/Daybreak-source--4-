import asyncio, json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        for m in ['xaravgi','avenue','petarSt']:
            rows = await pg.evaluate(f"""(() => {{ const d = game.maps['{m}']; const g = d.ground.map(r => r.slice()); 
              for (const b of d.blds) for (let j=0;j<b.h;j++) for (let i=0;i<b.w;i++) g[b.y+j][b.x+i]='#';
              for (const o of d.objs) g[o.y][o.x] = 'o'; for (const n of d.npcs) g[n.y][n.x] = 'N'; return g.map(r=>r.join('')); }})()""")
            print(m); [print(f'{i:2d} {r}') for i,r in enumerate(rows)]
        await b.close()
asyncio.run(main())
