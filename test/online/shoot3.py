import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':600})
        logs=[]
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
        pg.on('console', lambda m: logs.append(m.type+': '+m.text) if m.type in ('error','warning') else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html')
        await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=260):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def idle():
            for i in range(80):
                st = await pg.evaluate("[game.busy, game.ui.active, game.scene, game.fade]")
                if not st[0] and not st[1] and st[2]=='world' and st[3]==0: return True
                await press('Space',1,200)
            return False
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k)
        await press('Space'); await pg.wait_for_timeout(500)
        print('idle after intro', await idle())
        # kiosk: teleport in front of kiosk owner (13,13) -> stand at (14,13) facing left
        await pg.evaluate("void game.loadMap('xaravgi',14,13,'left')")
        await pg.wait_for_timeout(300); await press('Space'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/21_kiosk_ask.png')
        await press('ArrowDown'); await press('Space'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/22_kiosk_gossip.png')
        await idle()
        # trainer: walk into playground from south gate
        await pg.evaluate("void (game.loadMap('xaravgi',17,26,'up'), game.save.time=13*60)")
        await pg.wait_for_timeout(300)
        await pg.evaluate("void (game.npc('stelios').dir='down')")
        await hold('ArrowUp', 450)
        await pg.wait_for_timeout(1800)
        await pg.screenshot(path='shots/23_trainer_spot.png')
        print('busy after trainer step', await pg.evaluate("[game.busy, game.ui.say && game.ui.say.text]"))
        # escape battle quickly: give big level
        await pg.evaluate("void (game.save.party[0].level=20, game.save.party[0].hp=60)")
        for i in range(120):
            if await pg.evaluate("!!game.flag('beatStelios') && !game.busy"): break
            await press('Space',1,200)
        await pg.screenshot(path='shots/23b_after_trainer.png')
        print('after trainer', await pg.evaluate("JSON.stringify({f:game.save.flags, p:game.save.party.map(f=>[f.name,f.level,f.hp]), m:game.save.money})"))
        # wild battle in the weeds + recruit
        await pg.evaluate("void (game.loadMap('xaravgi',14,31,'up'), game.save.party[0].level=6, game.save.party[0].xp=216, game.save.party[0].hp=22, game.save.bag.beer=10)")
        await pg.evaluate("void game.runScript(()=>game.startBattle([['straydog',3]]))")
        await pg.wait_for_timeout(2200); await press('Space',2,500)
        for i in range(12):
            if await pg.evaluate("!!(game.battle && game.battle.menu)"): break
            await press('Space',1,300)
        # BAG -> beer
        await press('ArrowRight'); await press('Space'); await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/25_bag.png')
        opts = await pg.evaluate("game.ui.choice && game.ui.choice.opts")
        print('bag opts', opts)
        idx = [i for i,o in enumerate(opts) if o.startswith('Beer')][0]
        await press('ArrowDown', idx); await press('Space'); await pg.wait_for_timeout(400)
        for i in range(40):
            if await pg.evaluate("game.scene")=='world': break
            await press('Space',1,300)
            if await pg.evaluate("!!(game.battle && game.battle.menu)"):
                # try beer again
                await press('ArrowRight'); await press('Space'); await pg.wait_for_timeout(300)
                opts = await pg.evaluate("game.ui.choice && game.ui.choice.opts") or []
                b_ = [i for i,o in enumerate(opts) if o.startswith('Beer')]
                if b_: await press('ArrowDown', b_[0]); await press('Space')
        await idle()
        print('crew', await pg.evaluate("JSON.stringify(game.save.party.map(f=>[f.name,f.level,f.hp,f.xp]))"))
        # shopC closed
        await pg.evaluate("void (game.loadMap('xaravgi',4,29,'up'), game.save.time=600)")
        await pg.wait_for_timeout(300); await hold('ArrowUp', 300); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/26_shop_closed.png')
        await idle()
        # menu + save
        await press('Enter'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/27_menu.png')
        await press('ArrowDown',2); await press('Space'); await pg.wait_for_timeout(500)
        await idle()
        print('saved', await pg.evaluate("!!localStorage.getItem('xaravgi-save-v1')"))
        await pg.reload(); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/28_continue.png')
        await press('Space'); await pg.wait_for_timeout(1200)
        print('continued', await pg.evaluate("JSON.stringify([game.save.map, game.player.x, game.player.y, game.save.party.length])"))
        print('\n'.join(logs[:20]))
        await b.close()
asyncio.run(main())
