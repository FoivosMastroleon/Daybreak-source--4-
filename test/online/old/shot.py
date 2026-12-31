# usage: shot.py out_prefix "map,x,y,hour[,dist[,js]]" ...   renders one frame per spec, draw loop stopped between
import asyncio, sys, time
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    pre = sys.argv[1]; specs = sys.argv[2:]
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1300, 'height': 960})
        await ctx.route('**/*google*', lambda r: r.abort())
        await ctx.add_init_script("window.__noAdapt = true; window.__badtrip = false;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error','warning') and 'GPU stall' not in m.text and 'ERR_' not in m.text else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(800)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(250)
        for i, s in enumerate(specs):
            q = s.split(',', 5); mp, x, y, h = q[0], q[1], q[2], float(q[3]); dist = q[4] if len(q) > 4 else ''; js = q[5] if len(q) > 5 else ''
            await E(f"void (game.save.time = {h}*60, game.loadMap('{mp}', {x}, {y}, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.ui.toasts = [], game.ui.objLine = '', window.__distWant = {dist or 'null'}, game.r3d && ({dist or 'null'} ? (game.r3d.dist = {dist or 0}) : 0))")
            if js: await E(js)
            await pg.wait_for_timeout(2600)
            await pg.screenshot(path=f'{O}{pre}{i}.jpg', type='jpeg', quality=88)
        print('ERR', errs[:6]); await b.close()
asyncio.run(main())
