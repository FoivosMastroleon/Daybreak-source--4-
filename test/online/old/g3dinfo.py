import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760})
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(5000)
        print(await pg.evaluate("(() => { const r = game.r3d.renderer; const i = r.info; let meshes = 0; game.r3d.scene.traverse(o => { if (o.isMesh && o.visible) meshes++; }); return { calls: i.render.calls, tris: i.render.triangles, geos: i.memory.geometries, tex: i.memory.textures, meshes, chars: game.r3d.insts.size, w: r.domElement.width, h: r.domElement.height }; })()"))
        await b.close()
asyncio.run(main())
