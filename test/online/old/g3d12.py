import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '90_dlg_intro.png')
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        await E("void (game.save.time = 13*60, game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0, game.set('mi_rent'))"); await pg.wait_for_timeout(2000)
        await E("void game.runScript(async () => { await game.say('Koulouri, fresh this morning. You want one?', 'Agapoulas'); await game.say('Marmito. You still owe me for the laptop thing.', 'GIORGIO (SMS)'); await game.say('Yeah yeah. Tomorrow.', 'MARMITO'); await game.say('Would you also like some skunk?', 'PETAR'); game.objective('Find Frank on Kritis St and ask about Paris.'); })")
        await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '91_dlg_a.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '92_dlg_b.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '93_dlg_c.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '94_dlg_d.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '95_obj.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
