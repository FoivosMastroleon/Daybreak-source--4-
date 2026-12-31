import asyncio, math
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
    const vready = !ready && Math.abs(dx) < 8 && Math.abs(dy) < b.weapon.reach + 6;
    const keys = [];
    if (ready) { keys.push(dx > 0 ? 'right' : 'left'); keys.push('a'); }
    else if (vready) { keys.push(dy > 0 ? 'down' : 'up'); keys.push('a'); }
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
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(FAKE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def press(k='Space', n=1, ms=250):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def idle(maxn=60):
            for i in range(maxn):
                st = await pg.evaluate("[game.busy, game.ui.active, game.scene, game.fade]")
                if not st[0] and not st[1] and st[2]=='world' and st[3]==0: return True
                await press('Space',1,200)
            return False
        await press('Space'); await pg.wait_for_timeout(400); await idle()
        async def fight(team, coop, shotname, lvl=5):
            if coop:
                await pg.evaluate("padPress(8,true)"); await pg.wait_for_timeout(80); await pg.evaluate("padPress(8,false)"); await pg.wait_for_timeout(200)
            await pg.evaluate(f"void (game.heal(), game.save.party.forEach(f=>{{f.level={lvl}; f.hp=999; game.heal()}}), game.loadMap('xaravgi',17,33,'up'), game.save.time=13*60)")
            await pg.wait_for_timeout(200)
            await pg.evaluate(f"void game.runScript(()=>game.startBattle({team}))")
            await pg.wait_for_timeout(1300)
            t=0
            while await pg.evaluate("game.scene")=='brawl' and t<300:
                await pg.evaluate("bot()"); await pg.wait_for_timeout(70); t+=1
                if t==40: await pg.screenshot(path=f'shots/{shotname}.png')
            res = await pg.evaluate("game.save.party.map(f=>[f.name,f.hp]).join(' ')")
            await idle()
            print(team, 'coop' if coop else 'solo', 'ticks', t, 'party after:', res, 'money', await pg.evaluate("game.save.money"))
        await fight("[['junkie',3],['pickpocket',3]]", False, '40_solo')
        await fight("[['hooligan',5],['junkie',4],['pickpocket',4],['gambler',5]]", True, '41_coop')
        await fight("[['kormaz',6],['kormaz',7]]", True, '42_kormaz', 7)
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
