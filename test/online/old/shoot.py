import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':600})
        logs=[]
        pg.on('console', lambda m: logs.append(m.type+': '+m.text))
        pg.on('pageerror', lambda e: logs.append('PAGEERROR: '+str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html')
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/01_title.png')
        await pg.keyboard.press('Space')  # NEW GAME
        await pg.wait_for_timeout(900)
        await pg.screenshot(path='shots/02_intro.png')
        for i in range(12):
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(350)
        await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/03_home.png')
        for i in range(8):
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(300)
        # go outside: walk down to mat and out
        async def hold(k, ms):
            await pg.keyboard.down(k); await pg.wait_for_timeout(ms); await pg.keyboard.up(k)
        await hold('ArrowRight', 500); await hold('ArrowDown', 1500)
        await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/04_outside.png')
        # teleports
        for name,(m,x,y,t) in {'05_square':('xaravgi',17,13,10*60),'06_playground':('xaravgi',17,27,12*60),'07_west':('xaravgi',8,24,13*60),'08_restaurant':('xaravgi',28,17,15*60),'09_night':('xaravgi',17,30,23*60),'10_netcafe':('netcafe',6,8,12*60),'11_restaurant_in':('restaurant',7,8,12*60),'12_dusk':('xaravgi',33,30,19*60)}.items():
            await pg.evaluate(f"game.loadMap('{m}',{x},{y},'up'); game.save.time={t}; game.ui.say=null; game.ui.choice=null; game.busy=false;")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=f'shots/{name}.png')
        await pg.evaluate("game.loadMap('xaravgi',17,30,'up'); game.save.time=14*60; game.runScript(()=>game.startBattle([['hooligan',5]]))")
        await pg.wait_for_timeout(4000)
        await pg.screenshot(path='shots/13_battle_intro.png')
        for i in range(3):
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(500)
        await pg.screenshot(path='shots/14_battle_menu.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/15_moves.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/16_attack.png')
        await pg.evaluate("game.loadMap('xaravgi',6,24,'up'); game.save.time=2100")
        await pg.wait_for_timeout(1500)
        print('\n'.join(logs[:30]))
        await pg.screenshot(path='shots/17_shopC_open.png')
        await b.close()
asyncio.run(main())
