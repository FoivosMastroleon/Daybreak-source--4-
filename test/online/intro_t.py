import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        E = lambda js: pg.evaluate(js)
        await E("localStorage.clear()")
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(600)
        print('title choice', await E("game.ui.choice && game.ui.choice.opts"))
        await pg.keyboard.press('KeyZ')
        for i, t in enumerate([2500, 3000, 4500, 3800, 4800, 4500, 4500, 4000]):
            await pg.wait_for_timeout(t)
            st = await E("game.cine && [game.save.map, Math.round(game.cine.t*10)/10, game.cine.jail, game.fade]")
            print(i, st)
            await pg.screenshot(path=f'shots/12{i}_intro.png')
        await pg.wait_for_timeout(4000)
        print('after', await E("[!!game.cine, game.save.map, game.fade, game.ui.say && game.ui.say.text, game.save.time]"))
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
