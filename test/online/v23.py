import asyncio, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        sg = json.loads(await E("JSON.stringify(Object.entries(game.maps).filter(([i,m]) => !m.indoor).flatMap(([i, m]) => m.objs.filter(o => o.t === 'streetsign').map(o => [i, o.x, o.y, o.text, o.v])))"))
        print(len(sg)); print(sg)
        print(await E("JSON.stringify(Object.fromEntries(Object.entries(game.maps).filter(([i,m]) => !m.indoor).map(([i, m]) => [i, (m.exits||[]).map(e => e.side + ':' + e.to)])))"))
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle(n=60):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine && !game.loading"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await settle()
        shots = [s for s in sg if s[4] == 1][:4] + [s for s in sg if s[4] != 1][:4]
        for k, s in enumerate(shots):
            await E(f"void (game.save.time = 13*60, game.loadMap('{s[0]}', {s[1]}, {s[2]}+2, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1400)
            await pg.screenshot(path=O + f'sg{k}.png')
        # roof: leap, diagonal, roll
        L = await E("(() => { const l = game.maps.xaravgi.ladders[0]; return [l.x, l.y]; })()")
        await E(f"void (game.loadMap('xaravgi', {L[0]}, {L[1]}, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(150); await pg.keyboard.up('ArrowUp')
        for i in range(60):
            if await E("!game.climb && !game.player.moving && game.player.z > 4"): break
            await pg.wait_for_timeout(250)
        st = lambda: E("JSON.stringify([game.player.x, game.player.y, Math.round(game.player.z*10)/10])")
        print('roof', await st(), await E("(() => { const w = game.world, p = game.player, o = []; for (let y = p.y-3; y <= p.y+1; y++) { let r = ''; for (let x = p.x-6; x <= p.x+6; x++) r += (x===p.x&&y===p.y)?'@':(w.perchAt(x,y)>2.5?'#':'.'); o.push(r); } return o.join('|'); })()"))
        await pg.keyboard.down('ArrowRight'); await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(250); print('diag mid', await st(), await E('JSON.stringify(game.player.diag)')); await pg.wait_for_timeout(600); await pg.keyboard.up('ArrowRight'); await pg.keyboard.up('ArrowUp'); await pg.wait_for_timeout(500)
        print('diag', await st())
        await pg.keyboard.down('ArrowRight'); await pg.wait_for_timeout(60); await pg.keyboard.up('ArrowRight'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('KeyF'); await pg.wait_for_timeout(250); await pg.screenshot(path=O + 'r_leap.png'); await pg.wait_for_timeout(900)
        print('leap', await st())
        await pg.keyboard.down('ArrowLeft'); await pg.wait_for_timeout(60); await pg.keyboard.up('ArrowLeft'); await pg.wait_for_timeout(300)
        await pg.keyboard.press('KeyX'); await pg.wait_for_timeout(200); await pg.screenshot(path=O + 'r_roll.png'); await pg.wait_for_timeout(900)
        print('roll', await st())
        # car collision: parked cars, try walking into one from every side
        r = await E("""(() => { const w = game.world, res = []; for (const v of w.vehicles.filter(v => v.kind === 'car').slice(0, 6)) { const tx = Math.floor(v.x/16), ty = Math.floor(v.y/16); const around = []; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) around.push(w.blocked(tx+dx, ty+dy) ? '#' : '.'); res.push([Math.round(v.x), Math.round(v.y), Math.round(v.ang*100)/100, around.join('')]); } return JSON.stringify(res); })()""")
        print('cars', r)
        # exit popup on xaravgi west exit (to panorama)
        await E("void (game.loadMap('xaravgi', 3, RM.y('xaravgi', 5), 'left'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1500); await settle()
        await pg.screenshot(path=O + 'x_exit1.png')
        await E("void (game.loadMap('xaravgi', RM.x('xaravgi', 44), 3, 'up'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1500); await settle()
        await pg.screenshot(path=O + 'x_exit2.png')
        print('errors', errs); await b.close()
asyncio.run(main())
