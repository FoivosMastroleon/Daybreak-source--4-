import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/82_dialog.png')
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(120)
        # a choice menu
        await pg.evaluate("void game.ui.ask('Wanna buy something? Fresh frappe, koulouri, a lighter that works half the time.', ['FRAPPE  €3', 'KOULOURI  €1', 'NOTHING'], 'Kiosk Man')")
        await pg.wait_for_timeout(500); await pg.screenshot(path='shots/83_choice.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(300)
        await pg.evaluate("void (game.save.wanted = 3.2, game.showStatus = true)"); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/84_status.png')
        await pg.evaluate("void (game.showStatus = false, game.save.wanted = 0, game.save.time = 21.5*60, game.loadMap('xaravgi', 17, 20, 'down'))"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/85_night.png')
        # a fight
        await pg.evaluate("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 31, 'down'))"); await pg.wait_for_timeout(900)
        await pg.evaluate("void game.startBattle([['junkie',3],['hooligan',3],['dealer',4]], 'STREET', 0, [])")
        await pg.wait_for_timeout(1800); await pg.screenshot(path='shots/86_fight.png')
        await pg.evaluate("void (game.brawl.bodies.find(b=>b.side==='ally').state='attack')")
        await pg.wait_for_timeout(1300); await pg.screenshot(path='shots/87_fight2.png')
        print('errors', errs)
        await b.close()
asyncio.run(main())
