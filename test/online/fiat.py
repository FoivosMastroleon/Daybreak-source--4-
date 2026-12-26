import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(800)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(250)
        print(await E("JSON.stringify(game.maps.petarSt.warps.map(w => [w.x, w.y, w.dir, w.to]))"), await E("game.maps.petarSt.w"), await E("RM.px('petarSt', 5*16)"))
        print(await E("JSON.stringify(game.maps.xaravgi.warps.filter(w => w.to === 'petarSt').map(w => [w.x, w.y, w.tx, w.ty]))"))
        await E("void (game.set('momCar'), game.set('momCarFree'), game.objective('Drive the white Fiat back to Petar\\'s block (east of the square along P. Mela St).'))")
        await E("void (game.loadMap('avenue', 30, 17, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(800)
        print('fiat', await E("JSON.stringify(game.world.vehicles.filter(v => v.tag).map(v => [v.tag, Math.round(v.x), Math.round(v.y)]))"))
        # get in the fiat
        await E("""void (() => { const v = game.world.vehicles.find(v => v.tag === 'momcar'); game.player.x = Math.floor(v.x/16)+1; game.player.y = Math.floor(v.y/16); game.player.px = game.player.x*16; game.player.py = game.player.y*16; game.runScript(() => game.tryVehicle(v)); })()""")
        for i in range(20):
            await pg.wait_for_timeout(300)
            if await E("!!game.drive"): break
            await pg.keyboard.press('KeyZ')
        for i in range(30):
            if await E("!game.busy && !game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(250)
        print('driving', await E("JSON.stringify([!!game.drive, game.drive && game.drive.tag])"))
        # warp to the square's east edge, then into petarSt
        w = await E("JSON.stringify(game.maps.xaravgi.warps.find(w => w.to === 'petarSt'))")
        await E(f"game.runScript(() => game.driveWarp({w}))"); await pg.wait_for_timeout(2500)
        for i in range(30):
            if await E("!game.busy && !game.ui.active"): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(250)
        print('on', await E("JSON.stringify([game.save.map, !!game.drive, game.drive && game.drive.tag, Math.round(game.drive.x), Math.round(game.drive.y)])"))
        # drive east
        await pg.keyboard.down('ArrowRight')
        for i in range(12):
            await pg.wait_for_timeout(500)
            print(await E("JSON.stringify([game.save.map, !!game.drive, game.drive && [Math.round(game.drive.x), Math.round(game.drive.y), Math.round(game.drive.speed)], game.flag('momCarDone'), game.flag('obj').slice(0, 40)])"))
        await pg.keyboard.up('ArrowRight')
        print(await E("JSON.stringify(game.vehPen(game.drive, game.drive.x + 6, game.drive.y, game.drive.ang, 0))"))
        print(await E("JSON.stringify([game.world.def.objs.filter(o => o.x < 6).map(o => [o.t, o.x, o.y]), game.world.vehicles.map(v => [v.tag||v.kind, Math.round(v.x), Math.round(v.y), v.ai]), game.world.def.ground.slice(4, 12).map(r => r.slice(0, 8).join(''))])"))
        print('errors', errs); await b.close()
asyncio.run(main())
