import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        E = pg.evaluate
        async def pump():
            for i in range(80):
                st = await E("[!!game.ui.choice, !!game.ui.say, game.busy, game.fade]")
                if st[0]: await E("void (game.ui.choice.idx = game.ui.choice.opts.length - 1)"); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(120); continue
                if st[1]: await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(100); continue
                if not st[2] and st[3] == 0: return
                await pg.wait_for_timeout(80)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400); await pump()
        # Agapoulas
        await E("void (game.save.time = 12*60, game.loadMap('xaravgi', 16, 17, 'left'))"); await pg.wait_for_timeout(500)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        print('ask:', await E("game.ui.say && game.ui.say.text"), '| who:', await E("game.ui.say && game.ui.say.who"))
        await E("void (game.ui.choice.idx = 1)"); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        for i in range(3):
            print('says:', await E("game.ui.say && game.ui.say.text")); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        await pump()
        await pg.screenshot(path='shots/102_agapoulas.png')
        # signs
        await E("void game.loadMap('xaravgi', 6, 6, 'right')"); await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/103_signs.png')
        # walk west off Evripidou St
        for i in range(8): await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(200); await pg.keyboard.up('ArrowLeft')
        await pg.wait_for_timeout(1200); await pump()
        print('walked west ->', await E("[game.save.map, game.player.x, game.player.y]"))
        # drive back east into the square
        await E("void game.loadMap('panorama', 56, 7, 'down')"); await pg.wait_for_timeout(500)
        await E("""void (() => { const v = game.world.vehicles[0] || null; })()""")
        await E("void (game.enterVehicle(Object.assign(game.world.vehicles.find(v=>v.kind==='car') || {}, {})))") if False else None
        await E("void (window.__v = {id: 999, kind:'car', color:'#2a5aa8', x: 57*16, y: 4*16+8, ang: 0, speed: 0}, game.world.vehicles.push(window.__v), game.enterVehicle(window.__v), game.world.cars = [])")
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowUp'); await pg.wait_for_timeout(1200); await pump()
        print('drove east ->', await E("[game.save.map, !!game.drive, game.drive && Math.round(game.drive.x), game.drive && Math.round(game.drive.y)]"))
        await pg.screenshot(path='shots/104_arrive.png')
        # Petar
        await E("void (game.save.party.push(Object.assign({}, game.save.party[0], {name: 'PETAR', arch: 'petar'})))")
        await pg.wait_for_timeout(200)
        await E("void (game.drive && game.exitVehicle())")
        await pg.wait_for_timeout(300)
        # force the timer: wait for natural (up to 110 s) is too long; poke the module timer via bark directly for the screenshot
        await E("void game.ui.bark('Petar', 'Would you also like some skunk?')"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/105_petar.png')
        print(errs)
        await b.close()
asyncio.run(main())
