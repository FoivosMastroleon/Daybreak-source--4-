import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox','--disable-webgl'])
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(800)
        async def settle(n=80):
            for i in range(n):
                if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): return
                await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(160)
        await settle()
        await E("void (game.set('ch1Done'), game.save.money = 500)")
        async def talk(mp, nid):
            await E(f"void (game.loadMap('{mp}', 1, 1, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(400)
            ok = await E(f"(() => {{ const e = game.world.ents.find(q => q.id === '{nid}'); if (!e || e.hidden) return 'missing/hidden'; game.runScript(() => game.talk(e)); return 'ok'; }})()")
            await settle(); return ok
        state = lambda: E("JSON.stringify({cg7: game.flag('job_cg7'), step: game.flag('cg7Step'), cgb: game.flag('job_cgbattle'), chain: game.flag('job_cgchain'), got: game.flag('cgChainGot'), track: game.flag('activeJob'), met: Object.keys(game.save.flags.met || {}).join(','), bag: game.save.bag.kalizoap, gear: JSON.stringify(game.save.gearBag)})")
        print('nits 1', await talk('casagrande', 'nitsiokan'), await state())
        print('target', await E("JSON.stringify(game.guideTile && (game.guideTile(), game.__lastTarget))"))
        print('kiosk', await talk('xaravgi', 'kioskman'), await state())
        print('soroupis pan', await talk('panorama', 'soroupisP'), await state())
        print('soroupis house', await talk('casagrande', 'soroupisH'), await state())
        print('drlove 1', await talk('paliatzi', 'drlove'), await state())
        print('mc visible', await E("(() => { game.loadMap('xaravgi', 1, 1, 'down'); const e = game.world.ents.find(q => q.id === 'mc1'); return e && !e.hidden; })()"))
        await E("void (game.set('beatMC1'), game.set('beatMC2'), game.set('beatMC3'))"); await pg.wait_for_timeout(600); await settle()
        print('drlove 2', await talk('paliatzi', 'drlove'), await state())
        print('nits chain', await talk('casagrande', 'nitsiokan'), await state())
        print('stavros', await talk('avenue', 'stavros'), await state())
        print('nits done', await talk('casagrande', 'nitsiokan'), await state())
        print('people', await E("JSON.stringify(['drlove','soroupis','nitsiokan'].map(k => (game.save.flags.met || {})[k]))"))
        print('errors', errs); await b.close()
asyncio.run(main())
