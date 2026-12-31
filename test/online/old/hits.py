import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(350)
        await E("void (game.loadMap('xaravgi', 24, 24, 'down'), game.fade = 0, game.fadeTarget = 0)"); await pg.wait_for_timeout(1500)
        await E("void game.runScript(async () => { await game.startBattle([['cop', 3]], 'TEST', 0); })"); await pg.wait_for_timeout(2500)
        res = await E("""(() => { const br = game.brawl, me = br.bodies.find(q => q.side === 'ally' && q.ctl !== 'ai'), foe = br.bodies.find(q => q.side === 'foe');
          const out = {}; me.dir = 'right';
          for (const wk of ['fists', 'knife', 'club', 'chain']) { const row = [];
            me.weapon = { ...me.weapon, ...({fists:{reach:15,kind:'fist'},knife:{reach:17,kind:'knife'},club:{reach:21,kind:'club'},chain:{reach:24,kind:'chain'}})[wk] };
            for (const [dx, dy] of [[6,0],[9,0],[11,0],[13,0],[15,0],[18,0],[8,4],[8,6],[8,9],[-3,0]]) { me.hit.clear(); foe.inv = 0; foe.state = 'idle'; const hp = foe.f.hp = 999; foe.x = me.x + dx; foe.y = me.y + dy; br.meleeHits(me); row.push(dx + ',' + dy + ':' + (foe.f.hp < hp ? 'HIT' : '-')); }
            out[wk] = row.join(' '); }
          return JSON.stringify(out, null, 1); })()""")
        print(res)
        await b.close()
asyncio.run(main())
