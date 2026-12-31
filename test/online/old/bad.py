import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1400, 'height': 1000})
        await ctx.add_init_script("window.__noAdapt = true; window.__badtrip = true;")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type in ('error',) else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.save.time = 15*60, game.loadMap('panorama', 30, 22, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.ui.toasts = [])"); await pg.wait_for_timeout(3000)
        # early: normal trip
        await E("game.drugT.lsd = 70"); await pg.wait_for_timeout(2500)
        print(await E("JSON.stringify({busy: game.busy, act: game.ui.active, fade: game.fade, scene: game.scene, cine: !!game.cine, on: __bad.on, lsd: game.drugT.lsd})"))
        await pg.screenshot(path=O + 'bt0.png')
        await E("game.drugT.lsd = 50"); await pg.wait_for_timeout(1500)
        await E("game.r3d.trip.uniforms.bt.value = 1; __bad.k = 1")
        await E("game.drugT.lsd = 40"); await pg.wait_for_timeout(5000)
        await E("game.r3d.trip.uniforms.bt.value = 1"); await pg.wait_for_timeout(9000)
        await pg.screenshot(path=O + 'bt_hands.png')
        print(await E("JSON.stringify({k: __bad.k, n: __bad.things.map(t => t.k), u: game.r3d.trip.uniforms.bt.value, ls: game.r3d.trip.uniforms.ls.value, ta: game.tripAmts()})"))
        await pg.screenshot(path=O + 'bt1.png')
        await E("""(() => { const P = game.pj(game.player.px + 8, game.player.py + 8, 10); __bad.things = [
          {k:'shade', x: 40, y: 120, t: 1.5, life: 99, seed: 3, s: 1.2}, {k:'shade', x: 205, y: 70, t: 1.5, life: 99, seed: 7, s: 0.9},
          {k:'eyes', x: 170, y: 140, t: 3, life: 99, seed: 11, n: 6}, {k:'sigil', x: P.x, y: P.y + 4, t: 3, life: 99, seed: 5, s: 30},
          {k:'crawler', x: 90, y: 45, t: 1, life: 99, seed: 2, vx: 0.0001, vy: 0, s: 1.2}, {k:'hands', x: 0, y: 0, t: 2.5, life: 99, seed: 9, side: 0, n: 3},
          {k:'runes', x: 70, y: 30, t: 3, life: 99, seed: 4, n: 7}, {k:'floater', x: 120, y: 60, t: 1, life: 99, seed: 1, vx: 0.001, vy: 0, n: 0, s: 1.6}, {k:'floater', x: 150, y: 100, t: 1, life: 99, seed: 2, vx: -0.001, vy: 0, n: 1, s: 1.6}, {k:'floater', x: 95, y: 95, t: 1, life: 99, seed: 3, vx: 0.001, vy: 0, n: 2, s: 1.6}, {k:'whisper', x: 150, y: 40, t: 1, life: 99, seed: 1, text: 'they know your name'}]; __bad.spawn = 99; game.r3d.trip.uniforms.bt.value = 1; })()""")
        await pg.wait_for_timeout(1500)
        await E("game.ui.say = null; game.ui.choice = null; game.r3d.trip.uniforms.bt.value = 1"); await pg.wait_for_timeout(600)
        await pg.screenshot(path=O + 'bt2.png')
        await E("__bad.things.forEach(t => { if (t.k === 'floater') t.vx *= 1; t.t = 2.3 })"); await pg.wait_for_timeout(300)
        await pg.screenshot(path=O + 'bt3.png')
        await E("void (game.save.time = 22*60, game.loadMap('avenue', 30, 12, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null, game.drugT.lsd = 40, __bad.spawn = 0)"); await pg.wait_for_timeout(8000)
        print(await E("JSON.stringify({k: __bad.k, n: __bad.things.map(t => t.k)})"))
        await pg.screenshot(path=O + 'bt4.png')
        await E("game.drugT.lsd = 0.5"); await pg.wait_for_timeout(3000)
        print(await E("JSON.stringify({on: __bad.on, k: game.badK, toasts: game.ui.toasts.map(t => t.text)})"))
        print(errs[:4]); await b.close()
asyncio.run(main())
