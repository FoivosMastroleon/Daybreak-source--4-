# shared fast harness: boots the game once, logic is stepped without drawing, frames are drawn only on demand
import asyncio, json, os, time
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'; SAVE = '/home/claude/testsave.json'
class G: pass
async def boot(p, w=1300, h=960, gfx='cine'):
    b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
    ctx = await b.new_context(viewport={'width': w, 'height': h}, has_touch=True, is_mobile=True, device_scale_factor=2)
    await ctx.route('**/*', lambda r: r.continue_() if r.request.url.startswith(('file:', 'data:', 'blob:')) else r.abort())
    await ctx.add_init_script(f"window.__noAdapt = true; window.__badtrip = false; try {{ localStorage.setItem('xaravgi-gfx', '{gfx}') }} catch (e) {{}}")
    pg = await ctx.new_page(); g = G(); g.b = b; g.pg = pg; g.errs = []; g.E = pg.evaluate
    pg.on('pageerror', lambda e: g.errs.append(str(e)[:300])); pg.on('console', lambda m: g.errs.append(m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text and 'ERR_' not in m.text else None)
    await pg.goto('file:///home/claude/xaravgi/dist/index.html')
    await pg.wait_for_function('!!window.game && !!game.player', timeout=90000)
    await pg.evaluate("window.__pause = true; window.tap = (k, s = 0.1) => { __input.down(k); step(0.034); step(Math.max(0, s - 0.034)); __input.up(k); step(0.034); }; window.step = (s, dt = 1/30) => { for (let t = 0; t < s; t += dt) { game.update(dt); __input.endFrame(); } }")
    if not os.path.exists(SAVE):
        await pg.evaluate("window.__pause = false"); await pg.keyboard.press('Space'); await pg.wait_for_timeout(800)
        for i in range(80):
            if await g.E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await g.E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(250)
        json.dump(await g.E("JSON.parse(JSON.stringify(game.save))"), open(SAVE, 'w')); await pg.evaluate("window.__pause = true")
    else: await g.E("(s) => { game.resume(s) }", json.load(open(SAVE)))
    async def go(m, x, y, hour=15, dist=None, js=''):
        await g.E(f"window.__dist = {dist or 'null'}; game.save.time = {hour}*60; game.busy = false; game.loadMap('{m}', {x}, {y}, 'down'); game.fade = game.fadeTarget = 0; game.ui.loc = null; game.ui.toasts = []; game.ui.obj = null; game.pendingIntro = null; {js}")
    async def shot(name, n=2, hud=False):
        t = time.time()
        await g.E(f"(async () => {{ for (let i = 0; i < {n}; i++) {{ game.lastTime = performance.now() - 33; game.frame(performance.now()); await new Promise(r => setTimeout(r, 0)); }} }})()")
        if hud: await pg.screenshot(path=O + name + '.jpg', type='jpeg', quality=88)
        else:
            d = await g.E("game.r3d.canvas.toDataURL('image/jpeg', 0.9)"); import base64; open(O + name + '.jpg', 'wb').write(base64.b64decode(d.split(',')[1]))
        print(name, round(time.time() - t, 1), 's', flush=True)
    g.go, g.shot = go, shot; return g
def run(f, **k):
    async def m():
        async with async_playwright() as p:
            g = await boot(p, **k)
            try: await f(g)
            finally: print('ERR', g.errs[:5]); await g.b.close()
    asyncio.run(m())
