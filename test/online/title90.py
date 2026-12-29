# the title screen: the settings open from there, nothing covers anything, and the save on the PC stays as it is
import asyncio, os, json
from playwright.async_api import async_playwright
ARGS = ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']; O = '/home/claude/xaravgi/shots3d/'; bad = []
DESK = """window.desk=(()=>{const K='D:',L=localStorage;return {get:k=>L.getItem(K+k),set:(k,v)=>L.setItem(K+k,v),del:k=>L.removeItem(K+k),keys:()=>Object.keys(L).filter(k=>k.startsWith(K)).map(k=>k.slice(2)),quit:()=>{window.QUIT=1},log:()=>{},logs:()=>{},folder:()=>{},full:()=>{},onFull:()=>{},update:()=>{},restart:()=>location.reload()}})();"""
def ok(n, v, *a):
    print(('ok   ' if v else 'FAIL ') + n, *a, flush=True)
    if not v: bad.append(n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=ARGS)
        for tag, W, H in (('small', 835, 746), ('hd', 1920, 1080), ('web', 1100, 860)):
            cx = await b.new_context(viewport={'width': W, 'height': H}); pg = await cx.new_page(); E = pg.evaluate; await pg.add_init_script("localStorage.getItem('xaravgi-gfx')||localStorage.setItem('xaravgi-gfx','cur');" + ('' if tag == 'web' else DESK)); url = 'file://' + os.environ.get('HTML', '/home/claude/xaravgi/dist/index.html')
            async def up(sel="!!game.ui.choice&&game.fade===0"):
                for _ in range(200):
                    try:
                        if await E(sel): return True
                    except Exception: pass
                    await asyncio.sleep(.2)
                return False
            async def key(k): await E(f"__input.down('{k}')"); await asyncio.sleep(.12); await E(f"__input.up('{k}')"); await asyncio.sleep(.35)
            await pg.goto(url); await up(); await E("game.newSave(),game.save.money=777,game.save.map='home',game.save.x=1,game.save.y=3,game.persist()"); await pg.reload(); await up(); await asyncio.sleep(1.5)
            opts = await E("game.ui.choice.opts"); ok(f'{tag}: the menu', 'SETTINGS' in opts and opts[0] == 'CONTINUE' and (tag == 'web' or opts[-2:] == ['SETTINGS', 'QUIT GAME']), opts)
            y = await E("game.ui.choice.y"); ok(f'{tag}: every row is on the screen', y > 60 and y + len(opts) * 14.5 <= 174, y); await pg.screenshot(path=O + f'title_{tag}.jpg', type='jpeg', quality=88)
            S = await E("JSON.stringify(game.readSave())")
            for _ in range(opts.index('SETTINGS')): await key('down')
            await key('a'); ok(f'{tag}: Settings opens', await E("!!game.pause&&game.pause.tab==='settings'")); await pg.screenshot(path=O + f'tset_{tag}.jpg', type='jpeg', quality=88)
            seen = []
            for _ in range(4): await key('tabr'); seen.append(await E("game.pause.tab"))
            for k in ('map', 'inv'): await key(k); seen.append(await E("game.pause&&game.pause.tab"))
            ok(f'{tag}: only settings and controls here', set(seen) == {'settings', 'controls'}, seen)
            await E("game.pause.go('settings')"); L = await E("game.pause.rows().map(r=>r.label)"); ok(f'{tag}: no dev commands', 'Dev commands' not in L and 'Music volume' in L)
            await E("game.pause.idx.settings=game.pause.rows().findIndex(r=>r.label==='Effects volume')"); v0 = await E("game.pause.rows().find(r=>r.label==='Effects volume').pct()"); await key('left'); v1 = await E("game.pause.rows().find(r=>r.label==='Effects volume').pct()"); ok(f'{tag}: a volume changes', abs(v0 - v1 - .1) < .01, v0, v1)
            await key('b'); await up('!game.pause&&!!game.ui.choice'); ok(f'{tag}: back on the title, on Settings', await E("!game.pause&&game.scene==='title'&&!!game.ui.choice&&game.ui.choice.opts[game.ui.choice.idx]==='SETTINGS'"))
            # another picture style, from here
            await key('a'); await up('!!game.pause'); await E("game.pause.idx.settings=0;game.pause.gfx='sharp';window.MARK=1"); await key('a'); await up("!!game.ui.choice"); t = await E("[game.ui.say.text,game.ui.choice.opts]"); await key('down'); await key('a'); await up('!game.ui.choice'); ok(f'{tag}: cancel changes nothing', await E("window.MARK===1&&localStorage.getItem('xaravgi-gfx')==='cur'&&!!game.pause"), t)
            await E("game.pause.gfx='sharp'"); await key('a'); await up("!!game.ui.choice"); await key('a'); await up("window.MARK===undefined&&!!window.game&&!!game.ui.choice"); await asyncio.sleep(1)
            ok(f'{tag}: restarted with the new look, on the title', await E("game.scene==='title'&&localStorage.getItem('xaravgi-gfx')==='sharp'")); ok(f'{tag}: the save was not touched', await E("JSON.stringify(game.readSave())") == S)
            await key('a'); await up("game.scene==='world'"); ok(f'{tag}: Continue still continues', await E("game.scene==='world'&&game.save.money===777"))
            await cx.close()
        await b.close(); print('FAILED: ' + '; '.join(bad) if bad else 'ALL OK')
if __name__ == '__main__': asyncio.run(main())
