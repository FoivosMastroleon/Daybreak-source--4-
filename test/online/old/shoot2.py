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
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(600)
        for i in range(14): await pg.keyboard.press('Space'); await pg.wait_for_timeout(250)
        await pg.evaluate("void (game.scene='world', game.ui.say=null, game.ui.choice=null, game.busy=false, game.fade=0, game.fadeTarget=0)")
        await pg.evaluate("void (game.loadMap('xaravgi',17,30,'up'), game.save.time=14*60, game.runScript(()=>game.startBattle([['hooligan',5]])))")
        await pg.wait_for_timeout(2600)
        await pg.screenshot(path='shots/13_battle_intro.png')
        for i in range(2): await pg.keyboard.press('Space'); await pg.wait_for_timeout(700)
        await pg.screenshot(path='shots/14_battle_menu.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(400)
        await pg.screenshot(path='shots/15_moves.png')
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1800)
        await pg.screenshot(path='shots/16_attack.png')
        # mash through the battle
        for i in range(60):
            await pg.keyboard.press('Space'); await pg.wait_for_timeout(250)
            sc = await pg.evaluate("game.scene")
            if sc!='battle': break
        await pg.wait_for_timeout(800)
        await pg.screenshot(path='shots/17_after.png')
        st = await pg.evaluate("JSON.stringify({scene:game.scene, map:game.save.map, party:game.save.party.map(f=>[f.name,f.level,f.hp,f.xp]), money:game.save.money})")
        print(st)
        # dog battle + recruit test via night and trainer test
        await pg.evaluate("void (game.loadMap('xaravgi',17,24,'up'), game.save.time=13*60)")
        await pg.wait_for_timeout(300)
        # walk up into the playground: trainer should spot
        await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(700); await pg.keyboard.up('ArrowUp')
        await pg.wait_for_timeout(2500)
        await pg.screenshot(path='shots/18_trainer.png')
        await pg.evaluate("void (game.loadMap('xaravgi',6,24,'up'), game.save.time=2100)")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path='shots/19_shopC_open.png')
        await pg.evaluate("void (game.scene='battle')")
        await pg.evaluate("void (game.scene='world', game.ui.say=null, game.busy=false, game.loadMap('xaravgi',17,30,'up'), game.runScript(()=>game.startBattle([['straydog',4]])))")
        await pg.wait_for_timeout(2600)
        await pg.screenshot(path='shots/20_dog.png')
        print('\n'.join(logs[:30]))
        await b.close()
asyncio.run(main())
