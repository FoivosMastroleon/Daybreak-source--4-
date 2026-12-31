import asyncio, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e))); pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        async def settle():
            for i in range(60):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await settle()
        print(await E("JSON.stringify(Object.fromEntries(Object.entries(game.maps).filter(([k,m])=>m.ladders).map(([k,m])=>[k, m.ladders.map(l=>[l.x,l.y,l.h]), m.loot.map(l=>[l.item,l.x,l.y])])))"))
        L = await E("(() => { const l = game.maps.xaravgi.ladders[0]; return [l.x, l.y]; })()")
        await E(f"void (game.save.time = 13*60, game.loadMap('xaravgi', {L[0]}, {L[1]}, 'up'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(2500)
        await settle()
        await pg.screenshot(path=O + 'r0_ladder.png')
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(150); await pg.keyboard.up('ArrowUp'); await pg.wait_for_timeout(700)
        await pg.screenshot(path=O + 'r1_climb.png')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path=O + 'r2_roof.png')
        print('after climb', await E("JSON.stringify([game.player.x, game.player.y, game.player.z])"))
        # walk to the stash
        lt = await E("(() => { const l = game.maps.xaravgi.loot[0]; return [l.x, l.y, l.item]; })()")
        print('loot', lt)
        for step in range(30):
            pos = await E("[game.player.x, game.player.y, game.player.moving, game.busy]")
            if await E("game.busy || game.ui.active"): break
            dx, dy = lt[0] - pos[0], lt[1] - pos[1]
            if dx == 0 and dy == 0: break
            k = 'ArrowRight' if dx > 0 else 'ArrowLeft' if dx < 0 else ('ArrowDown' if dy > 0 else 'ArrowUp')
            await pg.keyboard.down(k); await pg.wait_for_timeout(260); await pg.keyboard.up(k); await pg.wait_for_timeout(120)
        await pg.wait_for_timeout(1500); await pg.screenshot(path=O + 'r3_loot.png')
        print('roof pos', await E("JSON.stringify([game.player.x, game.player.y, game.player.z, game.flag('loot_xaravgi:0')])"))
        await settle()
        # try to walk off the edge
        for k in ['ArrowDown'] * 8:
            await pg.keyboard.down(k); await pg.wait_for_timeout(260); await pg.keyboard.up(k); await pg.wait_for_timeout(100)
        print('edge', await E("JSON.stringify([game.player.x, game.player.y, game.player.z])"))
        await pg.wait_for_timeout(600); await pg.screenshot(path=O + 'r4_edge.png')
        # outfits
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0, game.save.party[0].gear.outfit = 'tiedye')"); await pg.wait_for_timeout(2000)
        await pg.screenshot(path=O + 'r5_tiedye.png')
        await E("void (game.save.party[0].gear.outfit = 'crewhood', game.save.party[0].gear.acc = 'balaclava', game.player.dir = 'up')"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path=O + 'r6_crew.png')
        for name, item in [('face_tiedye', 'tiedye|'), ('face_crew', 'crewhood|balaclava')]:
            o, a = item.split('|')
            d = await E(f"(game.save.party[0].gear.outfit = '{o}', game.save.party[0].gear.acc = '{a}' || undefined, game.r3d.faceCanvas(game.playerLook(), 'player').toDataURL())")
            import base64; open(O + name + '.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        await E("void (game.save.party[0].gear.outfit = 'hoodie', game.save.party[0].gear.acc = undefined)")
        for k, nm in [('coke', 'r7_coke'), ('lsd', 'r8_lsd'), ('pey', 'r9_pey')]:
            await E("void (game.drugT.coke = 0, game.drugT.lsd = 0, game.drugT.pey = 0, game.drugT.crash = 0)")
            await E(f"void (game.drugT.{k} = game.drugMax.{k} - 6)"); await pg.wait_for_timeout(2500)
            await pg.screenshot(path=O + nm + '.png')
        print('errors', errs[:8]); await b.close()
asyncio.run(main())
