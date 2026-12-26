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
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=250):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def idle(maxn=60):
            for i in range(maxn):
                st = await pg.evaluate("[game.busy, game.ui.active, game.scene, game.fade]")
                if not st[0] and not st[1] and st[2]=='world' and st[3]==0: return True
                await press('Space',1,200)
            return False
        await press('Space'); await pg.wait_for_timeout(400); await idle()
        # P2 joins with SELECT (button 8)
        await pg.evaluate("padPress(8,true)"); await pg.wait_for_timeout(100); await pg.evaluate("padPress(8,false)"); await pg.wait_for_timeout(300)
        print('party', await pg.evaluate("game.save.party.map(f=>f.name)"), 'p2', await pg.evaluate("game.follower && game.follower.x"))
        await pg.evaluate("void (game.save.time=13*60, game.loadMap('xaravgi',17,33,'up'))"); await pg.wait_for_timeout(300)
        await pg.evaluate("void game.runScript(()=>game.startBattle([['hooligan',5],['junkie',4],['pickpocket',4],['gambler',5]]))")
        await pg.wait_for_timeout(1500); await pg.screenshot(path='shots/30_brawl_start.png')
        # P1 fights: move + attack; P2: press A repeatedly
        for i in range(30):
            await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(120); await pg.keyboard.up('ArrowUp')
            await press('z',1,90); await pg.evaluate("padPress(0,true)"); await pg.wait_for_timeout(60); await pg.evaluate("padPress(0,false)")
            await press('z',1,90)
            if i==6: await pg.screenshot(path='shots/31_brawl_mid.png')
            if i==14: await pg.screenshot(path='shots/32_brawl_mid2.png')
            sc = await pg.evaluate("game.scene")
            if sc!='brawl': break
        st = await pg.evaluate("game.brawl ? JSON.stringify(game.brawl.bodies.map(b=>[b.side,b.name,b.ctl,b.f.hp,b.max,b.state])) : 'ended'")
        print('state', st)
        for i in range(60):
            if await pg.evaluate("game.scene")!='brawl': break
            await press('z',1,120)
        await pg.wait_for_timeout(500); await pg.screenshot(path='shots/33_after.png')
        await idle()
        print('after', await pg.evaluate("JSON.stringify({p:game.save.party.map(f=>[f.name,f.level,f.hp,f.xp]), m:game.save.money, w:game.save.wanted, gb:game.save.gearBag})"))
        # gun test
        await pg.evaluate("void (game.save.party.forEach(f=>{f.level=15; f.hp=999}), game.loadMap('xaravgi',17,24,'up'), game.save.time=22*60)")
        await pg.evaluate("void game.runScript(()=>game.startBattle([['gunman',8],['goon',8]]))")
        await pg.wait_for_timeout(3200); await pg.screenshot(path='shots/34_guns_night.png')
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
