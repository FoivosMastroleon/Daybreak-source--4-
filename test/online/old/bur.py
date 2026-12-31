import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.type + ': ' + m.text) if m.type in ('error','warning') else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        b0 = await E("(() => { const o = game.maps.xaravgi.objs.find(o => o.t === 'bench' && o.y > 30); return [o.x, o.y]; })()")
        print('bench', b0)
        await E(f"void (game.save.time = 15*60, game.loadMap('xaravgi', {b0[0]}, {b0[1]} + 1, 'up'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(2000)
        r0 = await E("game.save.respect")
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'b0.png')
        await pg.keyboard.press('KeyZ'); 
        for k, ms in enumerate([700, 1300, 1600, 1200]):
            await pg.wait_for_timeout(ms); await pg.screenshot(path=O + f'b{k+1}.png')
        for i in range(30):
            if await E("!!game.ui.say"): break
            await pg.wait_for_timeout(300)
        await pg.screenshot(path=O + 'b5.png'); await pg.keyboard.press('KeyZ')
        for i in range(150):
            if not await E("game.busy"): break
            if await E("!!game.ui.say"): await pg.keyboard.press('KeyZ')
            await pg.wait_for_timeout(300)
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(600); await pg.screenshot(path=O + 'b6.png'); await pg.keyboard.up('ArrowRight')
        print('after', await E("JSON.stringify({resp: game.save.respect, buruxi: game.buruxiT, dizzy: game.dizzyT, sit: game.player.sitting, busy: game.busy, at: game.flag('buruxiAt'), px: [game.player.x, game.player.y]})"), 'respect before', r0)
        print(errs); await b.close()
asyncio.run(main())
