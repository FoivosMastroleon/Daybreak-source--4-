import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':600})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=220):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        await press('Space'); await pg.wait_for_timeout(400)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await press('Space',1,150)
        await pg.evaluate("void (game.save.money=200, game.loadMap('panorama',11,18,'up'))"); await pg.wait_for_timeout(400)
        print('seller at', await pg.evaluate("(e=>[e.x,e.y])(game.npc('seller'))"))
        await press('Space'); await pg.wait_for_timeout(400); await press('Space')   # BROWSE
        await pg.wait_for_timeout(300); await press('ArrowDown'); await press('Space')  # knife
        await pg.wait_for_timeout(300); await pg.screenshot(path='shots/44_seller.png')
        await press('Space',2); await press('Escape'); await pg.wait_for_timeout(300)
        for i in range(10):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await press('Escape',1,200)
        print('gearBag', await pg.evaluate("JSON.stringify(game.save.gearBag)"), 'money', await pg.evaluate("game.save.money"))
        # equip: menu -> CREW -> MARMITO -> EQUIP -> WEAPON -> knife
        await press('Enter'); await press('Space'); await press('Space'); await press('ArrowDown'); await press('Space')
        await press('Space'); await pg.wait_for_timeout(300); await pg.screenshot(path='shots/45_equip.png'); await press('Space'); await pg.wait_for_timeout(300)
        await press('Space',2)
        print('gear', await pg.evaluate("JSON.stringify(game.save.party[0].gear)"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
