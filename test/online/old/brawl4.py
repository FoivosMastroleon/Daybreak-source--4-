import asyncio, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1500)
        E = pg.evaluate
        for i in range(80):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        await E("void (game.loadMap('panorama', 60, 19, 'down'), game.fade = 0, game.fadeTarget = 0, game.ui.loc = null)"); await pg.wait_for_timeout(1200)
        await E("void game.runScript(async () => { await game.startBattle([['goon', 6], ['goon', 6], ['goon', 6]], 'TEST', 0); })")
        await pg.wait_for_timeout(1500)
        await E("(() => { const br = game.brawl; for (const b of br.bodies) if (b.side === 'ally') { b.f.hp = 9999; b.max = 9999; } })()")
        for k in range(4):
            await pg.wait_for_timeout(3000)
            print(await E("""(() => { const br = game.brawl; const me = br.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai');
              return JSON.stringify({me: [Math.round(me.x), Math.round(me.y), (me.x/16)|0, (me.y/16)|0], arena: [br.bx0, br.by0, br.bx1, br.by1], foes: br.bodies.filter(b => b.side === 'foe').map(f => [Math.round(f.x), Math.round(f.y), (f.x/16)|0, (f.y/16)|0, f.state, f.cd > 0 ? 'cd' : '', br.free(f.x, f.y)]) }); })()"""))
        await pg.screenshot(path='/home/claude/xaravgi/shots3d/bp.png')
        await b.close()
asyncio.run(main())
