import asyncio, base64, sys
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
O = '/home/claude/xaravgi/shots3d/'
tag = sys.argv[1] if len(sys.argv) > 1 else 'a'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(4000)
        E = pg.evaluate
        keys = ['player', 'gioni', 'chelo', 'petar', 'drlove', 'kiosk', 'nitsiokan', 'woman', 'giorgio', 'morello']
        for i, k in enumerate(keys):
            for wide, nm in [(1, 'f'), (2.2, 'b')]:
                d = await E(f"(() => {{ const look = '{k}' === 'player' ? game.playerLook() : LOOKS['{k}']; const c = game.r3d.faceCanvas(look, '{k}', 320, {wide}); return c.toDataURL(); }})()")
                open(f'{O}fc_{tag}_{nm}{i}.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(main())
