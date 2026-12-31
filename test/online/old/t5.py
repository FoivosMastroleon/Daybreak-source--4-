import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':600})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=250):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def idle(maxn=60):
            for i in range(maxn):
                st = await pg.evaluate("[game.busy, game.ui.active, game.scene, game.fade]")
                if not st[0] and not st[1] and st[2]=='world' and st[3]==0: return True
                await press('Space',1,200)
            return False
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k)
        await press('Space'); await pg.wait_for_timeout(400); await idle()
        # bus: stand below bus stop (20,4)? bus stop occupies (20,4),(21,4); stand at (20,3)? that's building. stand at (22,4) facing left
        await pg.evaluate("void (game.save.time=11*60, game.loadMap('xaravgi',22,4,'left'))"); await pg.wait_for_timeout(300)
        await press('Space'); await pg.wait_for_timeout(300); await press('Space'); await pg.wait_for_timeout(300)
        await idle(); await pg.wait_for_timeout(500)
        print('map after bus:', await pg.evaluate("[game.save.map, game.player.x, game.player.y]"))
        await pg.screenshot(path='shots/20_panorama_arrive.png')
        for name,(m,x,y,t) in {'21_pan_center':('panorama',29,19,13*60),'22_pan_east':('panorama',44,18,14*60),'23_pan_west':('panorama',10,22,15*60),'24_pan_night':('panorama',35,17,22*60)}.items():
            await pg.evaluate(f"void (game.loadMap('{m}',{x},{y},'down'), game.save.time={t})"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'shots/{name}.png')
        await idle()
        # walk north out of the square to the Kormaz clubhouse
        await pg.evaluate("void (game.save.time=12*60, game.loadMap('xaravgi',42,1,'up'))"); await pg.wait_for_timeout(300)
        await hold('ArrowUp', 400); await pg.wait_for_timeout(1200); await idle()
        print('north exit ->', await pg.evaluate("[game.save.map, game.player.x, game.player.y]"))
        await pg.screenshot(path='shots/25_kormaz_ext.png')
        await pg.evaluate("void (game.save.flags.beatClubBiker=true, game.loadMap('clubhouse',6,7,'up'))"); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/26_clubhouse.png')
        # east to Petar's block
        await pg.evaluate("void game.loadMap('xaravgi',50,37,'right')"); await pg.wait_for_timeout(300)
        await hold('ArrowRight', 500); await pg.wait_for_timeout(1300); await idle()
        print('east exit ->', await pg.evaluate("[game.save.map, game.player.x, game.player.y]"))
        await pg.evaluate("void game.loadMap('petarSt',11,6,'up')"); await pg.wait_for_timeout(300)
        await press('Space'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/27_petar_block.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
