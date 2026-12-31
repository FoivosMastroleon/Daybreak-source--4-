import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page(viewport={'width': 900, 'height': 700})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(120):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(200)
        E = pg.evaluate
        async def scenario(name, setup, key, ms=2600):
            await E("void (game.loadMap('xaravgi', 20, 30, 'down'), game.fade = 0, game.fadeTarget = 0, game.save.time = 12*60)"); await pg.wait_for_timeout(300)
            await E("(() => { const v = game.world.vehicles.find(v => v.kind === 'car'); game.enterVehicle(v); game.driveMode = 'easy'; window.__v = v; window.__maxPen = 0; window.__t = setInterval(() => { const q = game.vehPen(__v, __v.x, __v.y, __v.ang); __maxPen = Math.max(__maxPen, q.wall + q.veh); }, 16); })()")
            await E(setup)
            await pg.keyboard.down(key); await pg.wait_for_timeout(ms); await pg.keyboard.up(key); await pg.wait_for_timeout(300)
            r = await E("(() => { clearInterval(__t); const q = game.vehPen(__v, __v.x, __v.y, __v.ang); return [Math.round(__v.x), Math.round(__v.y), Math.round(__v.speed), +__maxPen.toFixed(1), +q.total.toFixed(1)]; })()")
            print(name, 'pos/speed', r[:3], 'max penetration', r[3], 'final', r[4])
        # 1: drive west along P. Mela St into... put the car on a road facing a building (north of the road)
        await scenario('head-on into building', "(() => { const W = game.world; for (let y = 5; y < W.h - 5; y++) for (let x = 5; x < W.w - 5; x++) if (W.def.ground[y][x] === 'r' && W.def.ground[y-1][x] === 's' && W.solid[(y-2)*W.w+x] && W.solid[(y-3)*W.w+x]) { __v.x = x*16+8; __v.y = y*16+12; __v.ang = -Math.PI/2; __v.speed = 0; return; } })()", 'ArrowUp')
        await scenario('into a parked car', "(() => { const W = game.world, o = W.vehicles.find(o => o !== __v && o.kind === 'car'); __v.x = o.x - Math.cos(o.ang) * 90; __v.y = o.y - Math.sin(o.ang) * 90; __v.ang = o.ang; window.__o = o; window.__o0 = [o.x, o.y]; })()", 'ArrowRight' )
        print('parked car moved by', await E("Math.round(Math.hypot(__o.x - __o0[0], __o.y - __o0[1]))"))
        await scenario('scrape along a wall', "(() => { const W = game.world; for (let y = 5; y < W.h - 5; y++) for (let x = 5; x < W.w - 15; x++) if (W.def.ground[y][x] === 's' && W.solid[(y-1)*W.w+x] && W.solid[(y-1)*W.w+x+8] && !W.solid[y*W.w+x+4]) { __v.x = x*16+8; __v.y = y*16+9; __v.ang = -0.25; return; } })()", 'ArrowRight')
        print('errors', errs); await b.close()
asyncio.run(main())
