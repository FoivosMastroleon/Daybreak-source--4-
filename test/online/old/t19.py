import asyncio
from playwright.async_api import async_playwright
exec(open('/home/claude/t15.py').read().split('async def main')[0].split('from playwright.async_api import async_playwright')[1])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(GUIDE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append('console:'+m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(130)
        await pg.evaluate("void (game.set('ch6Start'), game.save.time = 6*60, game.loadMap('xaravgi', 4, 29, 'up'))")
        await pg.wait_for_timeout(900)
        print('shop open?', await pg.evaluate("game.shopC().open"), 'ch6Start', await pg.evaluate("game.flag('ch6Start')"), 'ch6Proof', await pg.evaluate("game.flag('ch6Proof')"))
        seen = []
        for i in range(30):
            await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(150); await pg.keyboard.up('ArrowUp')
            for k in range(12):
                t = await pg.evaluate("game.ui.say && game.ui.say.text")
                if t and (not seen or seen[-1] != t): seen.append(t)
                if not t: break
                await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
            if await pg.evaluate("game.flag('ch6Proof')"): break
        for t in seen: print(' -', t[:110])
        print('ch6Proof', await pg.evaluate("game.flag('ch6Proof')"), 'pos', await pg.evaluate("[game.save.map, game.player.x, game.player.y]"))
        print(errs)
        await b.close()
asyncio.run(main())
