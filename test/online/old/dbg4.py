import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
        await pg.evaluate("void (game.save.wanted=2.5, game.loadMap('xaravgi',35,31,'up'), game.copT=0)")
        for i in range(12):
            await pg.wait_for_timeout(500)
            print(await pg.evaluate("JSON.stringify({cops: game.world.ents.filter(e=>e.id.startsWith('cop')).map(e=>[e.x,e.y,e.dir,e.moving]), p:[game.player.x,game.player.y], busy:game.busy, ui:game.ui.active, fade:game.fade, scene:game.scene, w:game.save.wanted})"))
        await b.close()
asyncio.run(main())
