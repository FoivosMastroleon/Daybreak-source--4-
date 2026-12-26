import asyncio
from playwright.async_api import async_playwright
FAKE = """
window.__pad = {index:1, connected:true, axes:[0,0,0,0], buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
navigator.getGamepads = () => [null, window.__pad];
window.padPress = (i, on) => { window.__pad.buttons[i].pressed = on; };
// simple in-page bot for player 1 (keyboard) and player 2 (pad): walk to nearest foe, line up, attack, dodge sometimes
window.bot = () => {
  const br = game.brawl; if (!br) return;
  const kd = c => window.dispatchEvent(new KeyboardEvent('keydown', {code:c})), ku = c => window.dispatchEvent(new KeyboardEvent('keyup', {code:c}));
  for (const c of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']) ku(c);
  for (const i of [12,13,14,15,0]) __pad.buttons[i].pressed = false;
  for (const b of br.bodies) {
    if (b.side !== 'ally' || b.state === 'down' || b.ctl === 'ai') continue;
    const t = br.nearest(b, 'foe'); if (!t) continue;
    const dx = t.x - b.x, dy = t.y - b.y;
    const ready = Math.abs(dy) < 7 && Math.abs(dx) < b.weapon.reach + 4;
    const keys = [];
    if (ready) { keys.push(dx > 0 ? 'right' : 'left'); keys.push('a'); }
    else {
      if (Math.abs(dy) >= 5) keys.push(dy > 0 ? 'down' : 'up');
      if (Math.abs(dx) > b.weapon.reach - 2) keys.push(dx > 0 ? 'right' : 'left');
    }
    if (b.ctl === 'p1') { const m = {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight',a:'KeyZ'}; for (const k of keys) kd(m[k]); if (keys.includes('a')) setTimeout(()=>ku('KeyZ'), 40); }
    else { const m = {up:12,down:13,left:14,right:15,a:0}; for (const k of keys) __pad.buttons[m[k]].pressed = true; }
  }
};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':600})
        await pg.add_init_script(FAKE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=220):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def idle():
            for i in range(60):
                if not await pg.evaluate("game.busy || game.ui.active"): return
                await press('Space',1,180)
        await press('Space'); await pg.wait_for_timeout(400); await idle()
        await pg.evaluate("void (game.save.time=12*60, game.loadMap('xaravgi',39,38,'up'))"); await pg.wait_for_timeout(300)
        await pg.evaluate("void (game.player.y=37, game.player.py=37*16)"); await pg.wait_for_timeout(200)
        await press('Space'); await pg.wait_for_timeout(300); await press('Space',2,350)
        await pg.screenshot(path='shots/50_tamaloo_talk.png')
        await press('Space'); await pg.wait_for_timeout(300)   # LET'S GO
        await idle()
        print('party', await pg.evaluate("JSON.stringify(game.save.party.map(f=>[f.name,f.arch]))"), 'npcHidden', await pg.evaluate("game.npc('tamaloo').hidden"))
        # walk a few steps so he follows
        for k in ['ArrowLeft','ArrowLeft','ArrowUp']:
            await pg.keyboard.down(k); await pg.wait_for_timeout(260); await pg.keyboard.up(k); await pg.wait_for_timeout(150)
        await pg.wait_for_timeout(300); await pg.screenshot(path='shots/51_follow.png')
        # player 2 joins
        await pg.evaluate("padPress(8,true)"); await pg.wait_for_timeout(80); await pg.evaluate("padPress(8,false)"); await pg.wait_for_timeout(300)
        print('after p2', await pg.evaluate("JSON.stringify(game.save.party.map(f=>f.name))"))
        await pg.evaluate("void (game.loadMap('xaravgi',17,33,'up'))"); await pg.wait_for_timeout(200)
        await pg.evaluate("void game.runScript(()=>game.startBattle([['junkie',3],['stoner',4]]))"); await pg.wait_for_timeout(1500)
        await pg.screenshot(path='shots/52_p2_tamaloo.png')
        print('bodies', await pg.evaluate("JSON.stringify(game.brawl.bodies.map(b=>[b.name,b.ctl]))"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
