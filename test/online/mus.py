import asyncio
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required']
O = '/home/claude/xaravgi/shots3d/'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        pg = await b.new_page(viewport={'width': 1000, 'height': 760}); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(3500)
        E = pg.evaluate
        await pg.keyboard.press('Space'); await pg.wait_for_timeout(1000)
        for i in range(60):
            if await E("game.scene === 'world' && !game.busy && !game.ui.active && !game.cine"): break
            await pg.keyboard.press('Enter' if await E("!!game.cine") else 'KeyZ'); await pg.wait_for_timeout(300)
        # a tiny silent WAV, added 14 times under different names (no real songs needed for the test)
        print(await E("""(() => { const n = 8000, buf = new ArrayBuffer(44 + n * 2), v = new DataView(buf); const w = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
          w(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); w(8, 'WAVE'); w(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, n * 2, true);
          const fs = []; for (let i = 1; i <= 14; i++) fs.push(new File([buf], `Track ${String(i).padStart(2, '0')} - Kypseli Nights.wav`, { type: 'audio/wav' }));
          return music.addFiles(fs) + ' / ' + music.tracks.length + ' cur ' + music.cur + ' ' + music.name; })()"""))
        await E("void game.runScript(() => game.playlistMenu())"); await pg.wait_for_timeout(800)
        for i in range(10): await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(120)
        await pg.screenshot(path=O + 'm_list.png')
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        print('after pick', await E("[music.mode, music.cur, music.name, music.el && music.el.loop]"))
        await E("void game.runScript(() => game.playlistMenu())"); await pg.wait_for_timeout(600)
        await pg.keyboard.press('ArrowDown'); await pg.wait_for_timeout(150); await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(500)
        print('shuffle', await E("[music.mode, music.cur, music.name, music.order.join(',')]"))
        await pg.keyboard.press('KeyZ'); await pg.wait_for_timeout(300)
        await E("music.next()"); print('next', await E("[music.cur, music.name]"))
        # persistence: reload the page and see the playlist come back
        await pg.reload(); await pg.wait_for_timeout(4000)
        print('after reload', await E("[music.tracks.length, music.mode, music.name]"))
        print(errs); await b.close()
asyncio.run(main())
