import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page(viewport={'width': 900, 'height': 700})
        errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(120):
            if await pg.evaluate("game.scene === 'world' && !game.busy && !game.ui.active"): break
            await pg.keyboard.press('Enter' if i % 5 == 4 else 'Space'); await pg.wait_for_timeout(200)
        E = pg.evaluate
        await E("void (game.loadMap('kormazSt', 5, 5, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(800)
        vs = await E("game.world.vehicles.map(v => [v.id, v.kind, Math.round(v.x), Math.round(v.y), v.ang, v.tag||''])"); print(vs)
        v = vs[0]
        await E(f"(() => {{ const p = game.player; p.x = Math.floor({v[2]}/16); p.y = Math.floor({v[3]}/16) + 1; p.px = p.x*16; p.py = p.y*16; p.dir = 'up'; }})()")
        print('player', await E("[game.player.x, game.player.y]"), 'blocked above?', await E("game.world.blocked(game.player.x, game.player.y-1)"))
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        for i in range(10):
            st = await E("JSON.stringify([!!game.ui.choice, game.ui.say && game.ui.say.text, !!game.drive])"); print(st)
            if '"true' in st or st.startswith('[true'): await pg.keyboard.press('KeyZ')
            elif await E("!!game.ui.say"): await pg.keyboard.press('KeyZ')
            else: break
            await pg.wait_for_timeout(400)
        for i in range(12):
            if not await E('game.ui.active || game.busy'): break
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(350)
        print('drive', await E("JSON.stringify([!!game.drive, game.player.hidden, game.drive && game.drive.id, game.drive && Math.round(game.drive.x)])"))
        await pg.keyboard.down('ArrowDown'); await pg.wait_for_timeout(1500); await pg.keyboard.up('ArrowDown')
        print('after', await E("JSON.stringify([!!game.drive, game.player.hidden, game.drive && Math.round(game.drive.x), game.drive && Math.round(game.drive.y), game.drive && Math.round(game.drive.speed), game.world.vehicles.filter(v=>v.rider).length])"))
        print('hit', await E("(() => { const v = game.drive; const r = game.vehHits(v, v.x, v.y + 4, v.ang); const ty = Math.floor((v.y+18)/16), tx = Math.floor(v.x/16); return [JSON.stringify(r && {k: r.kind, e: r.ent && r.ent.id}), game.world.def.ground[ty][tx], game.world.solid[ty*game.world.w+tx], game.world.def.objs.filter(o => Math.abs(o.x-tx)<=1 && Math.abs(o.y-ty)<=1).map(o=>o.t+'@'+o.x+','+o.y).join(' ')]; })()"))
        print('errors', errs); await b.close()
asyncio.run(main())
