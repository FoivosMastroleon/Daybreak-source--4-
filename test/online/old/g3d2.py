import asyncio, sys, time
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1200, 'height': 900})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        for i in range(80):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(300)
        E = pg.evaluate
        # --- jump over a hedge (hedge column at x=12) ---
        await E("void (game.save.time = 11*60, game.loadMap('xaravgi', 13, 22, 'left'), game.fade = 0)"); await pg.wait_for_timeout(2500)
        print('before', await E("[game.player.x, game.player.y, game.world.low[22*game.world.w+12]]"))
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(180); await pg.screenshot(path=O + '10_jump_mid.png')
        await pg.wait_for_timeout(1500); print('after vault', await E("[game.player.x, game.player.y]"))
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(150); await pg.screenshot(path=O + '11_hop.png')
        # --- walk a few steps (animation) ---
        await pg.keyboard.down('ArrowDown'); await pg.wait_for_timeout(500); await pg.screenshot(path=O + '12_walk.png'); await pg.keyboard.up('ArrowDown')
        # --- brawl ---
        await E("void (game.loadMap('xaravgi', 26, 22, 'down'), game.fade = 0)"); await pg.wait_for_timeout(2000)
        await E("void game.runScript(() => game.startBattle([['goon', 5], ['junkie', 5]]))")
        await pg.wait_for_timeout(4000); await pg.screenshot(path=O + '13_brawl.png')
        for i in range(6): await pg.keyboard.press('Space'); await pg.wait_for_timeout(120)
        await pg.screenshot(path=O + '14_brawl_hit.png')
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(150); await pg.screenshot(path=O + '15_brawl_jump.png')
        print('brawl', await E("game.brawl ? game.brawl.bodies.map(b => [b.name, b.state, Math.round(b.f.hp)]) : null"))
        await E("void (game.brawl && game.brawl.bodies.filter(b=>b.side==='foe').forEach(b => { b.f.hp = 0; b.state='down'; b.t=0; }))"); await pg.wait_for_timeout(3000)
        for i in range(30):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(300)
        # --- drive ---
        await E("void (game.save.time = 20.5*60)")
        await E("(() => { const v = game.world.vehicles.find(v => v.kind === 'car'); game.player.x = Math.round(v.x/16); game.player.y = Math.round(v.y/16)+2; game.enterVehicle(v); })()")
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(2500); await pg.screenshot(path=O + '16_drive.png'); await pg.keyboard.up('ArrowUp')
        print('drive', await E("game.drive ? [Math.round(game.drive.x), Math.round(game.drive.y), Math.round(game.drive.speed)] : null"))
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
