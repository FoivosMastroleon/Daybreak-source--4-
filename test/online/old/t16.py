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
        await pg.evaluate("void (game.set('metGiorgio'), game.save.party[0].level=7, game.save.party[0].hp=999, game.heal(), game.loadMap('xaravgi', 20, 10, 'right'), game.refreshNpcs())")
        await pg.wait_for_timeout(600)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(400)
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(1500)
        for i in range(30): 
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(150)
            if await pg.evaluate("game.scene==='brawl'"): break
        print('scene', await pg.evaluate("game.scene"))
        for i in range(400):
            if await pg.evaluate("game.scene!=='brawl'"): break
            await pg.evaluate("bot()"); await pg.wait_for_timeout(60)
            if i in (20,60,120): await pg.screenshot(path=f'shots/71_fight_{i}.png'); print(await pg.evaluate("JSON.stringify(game.brawl.bodies.map(b=>[b.side,b.f.name,Math.round(b.x),Math.round(b.y),Math.round(b.hp),b.max,b.atk,b.def,b.weapon.name,b.state]))"))
        for i in range(40):
            st = await pg.evaluate("JSON.stringify([game.busy, game.ui.active, game.scene, game.fade, game.fadeTarget, !!game.ui.say, game.flag('hasLaptop'), game.clock])")
            if i%5==0: print(st)
            await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(200)
        await pg.screenshot(path='shots/70_laptop.png')
        print(errs)
        await b.close()
asyncio.run(main())
