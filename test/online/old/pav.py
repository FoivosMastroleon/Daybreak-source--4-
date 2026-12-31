import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        ctx = await b.new_context(viewport={'width': 1200, 'height': 900})
        await ctx.add_init_script("try { localStorage.setItem('xaravgi-gfx', 'cur'); } catch (e) {}")
        pg = await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        print(await E("JSON.stringify({pan: game.maps.panorama.warps.filter(w => w.to === 'avenue').map(w => [w.x, w.y, w.tx, w.ty]), av: game.maps.avenue.warps.filter(w => w.to === 'panorama').map(w => [w.x, w.y, w.tx, w.ty]), exits: game.maps.panorama.exits.map(e => e.side + e.to + ' ' + e.y0 + '-' + e.y1), bars: game.maps.panorama.barricades.map(b => b.side + b.x0 + ',' + b.y0 + '-' + b.x1 + ',' + b.y1), bus: game.maps.panorama.bus})"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        # drive a car east off the avenue
        w = await E("(() => { const w = game.maps.avenue.warps.find(q => q.to === 'panorama'); return [w.x, w.y]; })()")
        await E(f"void (game.save.time = 13*60, game.loadMap('avenue', {w[0]} - 4, {w[1]} + 1, 'right'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        await E("(() => { const v = game.world.vehicles.find(v => v.kind === 'car' && !v.police) ; const p = game.player; v.x = p.px + 8; v.y = p.py + 8; v.ang = 0; game.enterVehicle(v); game.set('driveTut'); game.set('driveTut2'); })()")
        await pg.keyboard.down('ArrowRight'); 
        for i in range(30):
            await pg.wait_for_timeout(300)
            if await E("game.save.map === 'panorama' && game.fade === 0"): break
        await pg.keyboard.up('ArrowRight'); await pg.wait_for_timeout(1500)
        print('arrived', await E("JSON.stringify([game.save.map, game.drive && [Math.round(game.drive.x/16), Math.round(game.drive.y/16), Math.round(game.drive.ang*100)/100], game.player.x, game.player.y])"))
        await pg.screenshot(path=O + 'pav.png')
        print(errs); await b.close()
asyncio.run(main())
