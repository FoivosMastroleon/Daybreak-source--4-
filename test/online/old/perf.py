import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        r = await pg.evaluate("""(() => { const out = {}; for (const m of ['xaravgi','panorama','kormazSt','petarSt','netcafe']) { delete game.worlds[m]; const t0 = performance.now(); game.loadMap(m, 5, 5, 'down'); out[m] = Math.round(performance.now() - t0); } game.loadMap('xaravgi', 17, 20, 'down'); return out; })()""")
        print('map build ms', r)
        await pg.wait_for_timeout(1000)
        fr = await pg.evaluate("""new Promise(res => { let n = 0, t0 = performance.now(); const f = () => { n++; if (n < 120) requestAnimationFrame(f); else res(Math.round((performance.now() - t0) / n * 10) / 10); }; requestAnimationFrame(f); })""")
        rt = await pg.evaluate("""(() => { const t0 = performance.now(); for (let i = 0; i < 30; i++) game.render(); return Math.round((performance.now() - t0) / 30 * 10) / 10; })()""")
        print('ms per rAF', fr, ' ms per render()', rt)
        mem = await pg.evaluate("Object.values(game.worlds).reduce((a, w) => a + w.base.width * w.base.height * 8, 0) / 1e6")
        print('world canvas MB', round(mem))
        await b.close()
asyncio.run(main())
