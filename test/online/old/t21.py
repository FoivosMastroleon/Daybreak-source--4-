import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--autoplay-policy=no-user-gesture-required'])
        pg = await b.new_page(viewport={'width':960,'height':760})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/106_title_music.png')
        await pg.set_input_files('#musicFile', '/home/claude/tone.wav'); await pg.wait_for_timeout(300)
        lv = lambda: pg.evaluate("[game.mood(), Math.round(music.level*100)/100, music.el && !music.el.paused, music.loaded, music.name]")
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(2500)
        print('title', await lv())
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500)
        print('prologue', await lv())
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(110)
        await pg.evaluate("void (game.ui.obj = null)"); await pg.wait_for_timeout(2500)
        print('game', await lv())
        await pg.evaluate("void game.say('Testing, one two.', 'Somebody')"); await pg.wait_for_timeout(1500)
        print('dialogue', await lv())
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(200); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        await pg.evaluate("void (game.save.time = 12*60, game.loadMap('xaravgi', 24, 31, 'down'), game.startBattle([['junkie',3]], 'TEST', 0))"); await pg.wait_for_timeout(2500)
        print('fight', await lv())
        await pg.keyboard.press('KeyM'); await pg.wait_for_timeout(1500)
        print('muted', await lv(), await pg.evaluate("music.enabled"))
        print('stored name', await pg.evaluate("localStorage.getItem('xaravgi-music')"))
        await pg.reload(); await pg.wait_for_timeout(1800)
        print('after reload loaded', await pg.evaluate("[music.loaded, music.name, music.enabled]"))
        print(errs)
        await b.close()
asyncio.run(main())
