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
        await pg.evaluate("void (game.save.party[0].level = 10, game.heal && game.heal(), game.loadMap('cafe', 8, 3, 'up'))")
        await pg.wait_for_timeout(800)
        await pg.evaluate("void (window.__r = null, game.startBattle([['gambler', 10], ['drunk', 11]], 'CAFE REGULARS', 0).then(r => window.__r = r))")
        await pg.wait_for_timeout(1500)
        for i in range(1500):
            if await pg.evaluate("window.__r !== null"): break
            if await pg.evaluate("game.scene === 'brawl'"): await pg.evaluate("bot()")
            await pg.wait_for_timeout(50)
            if i in (60, 300, 900): 
                await pg.screenshot(path=f'shots/89_cafe_{i}.png')
                print(i, await pg.evaluate("JSON.stringify(game.brawl && game.brawl.bodies.map(b=>[b.side,b.name,Math.round(b.x),Math.round(b.y),Math.round(b.f.hp),b.state]))"))
        print('result', await pg.evaluate("window.__r"), 'iters', i)
        print(errs)
        await b.close()
asyncio.run(main())
