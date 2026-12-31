import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        # find a bench with free tile south of it
        spot = await E("""(() => { game.loadMap('xaravgi', 20, 20, 'down'); game.fade = 0; game.fadeTarget = 0; const w = game.world; for (const o of w.def.objs) if (o.t === 'bench' && !w.blocked(o.x, o.y + 1)) return [o.x, o.y]; })()""")
        print('bench', spot)
        await E(f"void (game.loadMap('xaravgi', {spot[0]}, {spot[1]+1}, 'up'), game.fade = 0)"); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(250); await pg.screenshot(path=O + '70_jump_bench_mid.png')
        await pg.wait_for_timeout(2500); print('on bench', await E("[game.player.x, game.player.y, game.player.z]")); await pg.screenshot(path=O + '71_on_bench.png')
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(700); await pg.keyboard.up('ArrowRight'); await pg.wait_for_timeout(1500)
        print('walk on bench', await E("[game.player.x, game.player.y, game.player.z]"))
        # car roof
        car = await E("(() => { const v = game.world.vehicles.find(v => v.kind === 'car'); return [Math.floor(v.x/16), Math.floor(v.y/16), v.ang]; })()"); print('car', car)
        await E(f"""(() => {{ const w = game.world; const cx = {car[0]}, cy = {car[1]}; for (const [dx, dy, d] of [[1,0,'left'],[-1,0,'right'],[0,1,'up'],[0,-1,'down'],[2,0,'left'],[-2,0,'right']]) {{ if (!w.blocked(cx+dx, cy+dy) && w.perchAt(cx+dx-(d==='left'?1:d==='right'?-1:0), cy+dy-(d==='up'?1:d==='down'?-1:0)) > 0) {{ const p = game.player; p.x = cx+dx; p.y = cy+dy; p.px = p.x*16; p.py = p.y*16; p.dir = d; p.z = 0; return; }} }} }})()""")
        await pg.wait_for_timeout(1500); await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(2500)
        print('on car', await E("[game.player.x, game.player.y, game.player.z]")); await pg.screenshot(path=O + '72_on_car.png')
        # graffiti tour
        await E("void (game.player.z = 0, game.save.time = 14*60, game.loadMap('panorama', 30, 20, 'down'), game.fade = 0)"); await pg.wait_for_timeout(3000); await pg.screenshot(path=O + '73_graff_a.png')
        await E("void (game.loadMap('xaravgi', 36, 30, 'down'), game.fade = 0)"); await pg.wait_for_timeout(3000); await pg.screenshot(path=O + '74_graff_b.png')
        await E("void (game.loadMap('kormazSt', 12, 10, 'down'), game.fade = 0)"); await pg.wait_for_timeout(3000); await pg.screenshot(path=O + '75_graff_c.png')
        # drive through a bin
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
