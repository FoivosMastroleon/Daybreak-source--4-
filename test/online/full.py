
import asyncio
from playwright.async_api import async_playwright
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',headless=False,args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--window-size=1100,700']); c=await b.new_context(no_viewport=True); pg=await c.new_page(); pg.on('pageerror',lambda e:print('ERR',e))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_function('!!window.game&&!!game.player',timeout=90000); await pg.evaluate("game.blind=true;0")
        S="[!!document.fullscreenElement,document.body.className,innerWidth,innerHeight,document.getElementById('help').offsetHeight].join()"
        async def u(v):
            for _ in range(250):
                if (await pg.evaluate("!!document.fullscreenElement"))==v: break
                await asyncio.sleep(.1)
            await asyncio.sleep(3); await pg.evaluate("game.resize();0"); return await pg.evaluate(S)
        print('window',await pg.evaluate(S)); await pg.click('#fullBtn'); print('button',await u(True)); await pg.keyboard.press('Alt+Enter'); print('alt enter',await u(False)); await pg.keyboard.press('Alt+Enter'); print('again',await u(True)); await b.close()
asyncio.run(m())
