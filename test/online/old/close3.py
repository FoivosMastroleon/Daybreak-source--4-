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
        shots = [('gioni', 1, -0.3, 0), ('kiosk', 1, -0.3, 0), ('giorgaras', 1, -0.3, 0), ('arman', 1, -0.3, 0), ('giorgio', 1, -0.3, 0), ('morello', 1, 0.5, 0),
                 ('drlove', 1, -0.3, 0), ('petar', 1, -0.3, 0), ('stavros', 1, -0.3, 0), ('soroupis', 1, -0.3, 0), ('nitsiokan', 1, -0.3, 0), ('player', 1, -0.3, 0)]
        for i, (k, wide, yaw, drop) in enumerate(shots):
            d = await E(f"(() => {{ const look = '{k}' === 'player' ? game.playerLook() : LOOKS['{k}']; const c = game.r3d.faceCanvas(look, '{k}', 300, {wide}, {yaw}, {drop}); return c.toDataURL(); }})()")
            open(f'{O}cl_{tag}{i}.png', 'wb').write(base64.b64decode(d.split(',')[1]))
        await b.close()
asyncio.run(main())
