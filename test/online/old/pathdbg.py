import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl'])
        pg = await b.new_page()
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(2500)
        print(await pg.evaluate("""(() => { game.loadMap('xaravgi', 26, 38, 'down'); const hop = game.guideHop({map:'netcafe', x:6, y:3}); return [JSON.stringify(hop), game.pathStep(26, 38, hop.x, hop.y, game.player), game.pathStep(26,38,10,38,game.player), game.world.blocked(hop.x, hop.y, game.player), game.world.def.ground[hop.y][hop.x], game.world.def.warps.filter(w => w.to === 'netcafe').map(w => [w.x,w.y,w.dir]).join(' ')]; })()"""))
        await b.close()
asyncio.run(main())
