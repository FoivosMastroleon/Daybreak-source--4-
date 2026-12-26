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
        async def idle(maxn=80):
            for i in range(maxn):
                st = await pg.evaluate("[game.busy, game.ui.active, game.scene, game.fade]")
                if not st[0] and not st[1] and st[2]=='world' and st[3]==0: return True
                await press('Space',1,220)
            return False
        async def shot(n): await pg.screenshot(path=f'shots/{n}.png')
        await press('Space'); await pg.wait_for_timeout(400)
        await press('Space',4,400); await pg.wait_for_timeout(1500); await shot('01_prologue_banner')
        await idle(); await shot('02_home')
        print('obj:', await pg.evaluate("game.flag('obj')"))
        # go to net cafe: teleport outside door then walk up
        await pg.evaluate("void game.loadMap('xaravgi',4,15,'up')")
        await pg.wait_for_timeout(300); await shot('03_netzone_outside')
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(500); await pg.keyboard.up('ArrowUp')
        await pg.wait_for_timeout(1200)
        # inside: teleport near giorgio (6,4) facing up
        await idle()
        await pg.evaluate("void (game.npc('babis') && (game.save.flags.beatBabis=true), game.save.flags.beatFotis=true, game.loadMap('netcafe',6,4,'up'))")
        await pg.wait_for_timeout(300); await press('Space'); await pg.wait_for_timeout(500); await shot('04_giorgio')
        await idle(); await pg.wait_for_timeout(500)
        print('obj:', await pg.evaluate("game.flag('obj')"))
        # laptop: stand at (21,11)? laptop at (21,10); stand below at (21,11) facing up
        await pg.evaluate("void game.loadMap('xaravgi',17,11,'up')")
        await pg.wait_for_timeout(400); await shot('05_spotC')
        await pg.evaluate("void (game.loadMap('xaravgi',21,11,'up'))")
        await pg.wait_for_timeout(300); await press('Space'); await pg.wait_for_timeout(400); await shot('06_grab')
        await press('Space'); await pg.wait_for_timeout(1500)
        await pg.evaluate("void (game.save.party[0].level=12, game.save.party[0].hp=50)")
        for i in range(80):
            if await pg.evaluate("game.flag('hasLaptop') && !game.busy"): break
            if i==6: await shot('07_battle_kormaz')
            await press('Space',1,220)
        print('laptop', await pg.evaluate("[game.flag('hasLaptop'), game.save.wanted, game.flag('obj')]"))
        await pg.wait_for_timeout(300); await shot('08_after_laptop')
        await pg.evaluate("void game.loadMap('netcafe',6,4,'up')"); await pg.wait_for_timeout(300)
        await press('Space'); await idle()
        print('after deliver', await pg.evaluate("[game.flag('laptopDelivered'), game.save.money, game.flag('obj')]"))
        # tour shots
        for name,(m,x,y,t) in {'10_kiosk_playground':('xaravgi',17,19,12*60),'11_spotD':('xaravgi',17,33,13*60),'12_south':('xaravgi',17,40,14*60),'13_restaurant_out':('xaravgi',28,16,15*60),'14_restaurant_in':('restaurant',7,7,12*60),'15_morello':('xaravgi',5,16,21*60)}.items():
            await pg.evaluate(f"void (game.loadMap('{m}',{x},{y},'up'), game.save.time={t})")
            await pg.wait_for_timeout(500); await shot(name)
        await pg.evaluate("void (game.loadMap('restaurant',12,7,'up'))"); await pg.wait_for_timeout(300)
        await press('Space'); await pg.wait_for_timeout(600); await shot('16_gioni')
        print('errors', errs)
        await b.close()
asyncio.run(main())
