import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def shoot(p, mode):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    ctx = await b.new_context(viewport={'width': 1600, 'height': 1060})
    await ctx.add_init_script(f"try {{ localStorage.setItem('xaravgi-gfx', '{mode}'); }} catch (e) {{}} window.__noAdapt = true;")
    pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
    E = pg.evaluate
    await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
    for i in range(60):
        if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
        await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
    await E("void (game.save.time = 16*60 + 30, game.loadMap('avenue', RM.x('avenue', 26), RM.y('avenue', 19), 'left'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.ui.obj = null, game.ui.hideObj = true, game.r3d.quality = 1)")
    # a little cast around Marmito for the close look
    await E("""(() => { const w = game.world, p = game.player; const mk = (id, dx, dy, dir, look) => { const e = { ...p, id, x: p.x + dx, y: p.y + dy, px: (p.x + dx) * 16, py: (p.y + dy) * 16, dir, look: LOOKS[look], def: { name: '' }, moving: false, hidden: false }; w.ents.push(e); };
})()""")
    await pg.wait_for_timeout(1500)
    pass
    await pg.wait_for_timeout(4500)
    await pg.screenshot(path=f'{O}gfx_{mode}.png')
    print(mode, errs[:2], await E("[game.r3d.canvas.width, game.r3d.quality, game.r3d.dist]")); sys.stdout.flush()
    await b.close()
async def main():
    async with async_playwright() as p:
        for m in sys.argv[1:]: await shoot(p, m)
asyncio.run(main())
