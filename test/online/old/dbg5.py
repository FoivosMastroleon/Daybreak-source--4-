import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
        await pg.evaluate("void (game.save.money=100, game.save.wanted=3, game.loadMap('xaravgi',35,31,'up'), game.runScript(()=>game.startBattle([['cop',25],['cop',25]],'POLICE',0)))")
        await pg.wait_for_timeout(3000); await pg.screenshot(path='shots/ch1_cops_fight.png')
        texts=[]
        for t in range(400):
            st = await pg.evaluate("[game.scene, game.ui.say && game.ui.say.text, game.busy]")
            if st[1] and st[1] not in texts: texts.append(st[1])
            if st[1]: await pg.keyboard.press('Space'); await pg.wait_for_timeout(150); continue
            if not st[2] and st[0]=='world': break
            await pg.wait_for_timeout(100)
        print('\n'.join(texts))
        print(await pg.evaluate("JSON.stringify({map:game.save.map, money:game.save.money, wanted:game.save.wanted, bail:game.flag('bailCount')})"), errs)
        await b.close()
asyncio.run(main())
