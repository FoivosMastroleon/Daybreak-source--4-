import asyncio
from playwright.async_api import async_playwright
FAKE = """
window.__pad = {index:1, connected:true, axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
navigator.getGamepads = () => [null, window.__pad];
window.padPress = (i, on) => { window.__pad.buttons[i].pressed = on; };
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(FAKE)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(150)
        await pg.evaluate("padPress(8,true)"); await pg.wait_for_timeout(80); await pg.evaluate("padPress(8,false)"); await pg.wait_for_timeout(200)
        print(await pg.evaluate("JSON.stringify({party: game.save.party.map(f=>[f.name,f.hp]), p2: 1, busy: game.busy, scene: game.scene})"))
        await pg.evaluate("void (game.loadMap('xaravgi',17,33,'up'))"); await pg.wait_for_timeout(200)
        await pg.evaluate("void game.runScript(()=>game.startBattle([['junkie',3],['gambler',4],['drunk',4]]))"); await pg.wait_for_timeout(2600)
        await pg.screenshot(path='shots/43_p2_check.png')
        print(await pg.evaluate("JSON.stringify(game.brawl && game.brawl.bodies.map(b=>[b.side,b.name,b.ctl]))"))
        await b.close()
asyncio.run(main())
