import asyncio
from playwright.async_api import async_playwright
GUIDE = """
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

window.guideBot = () => {
  const kd = k => window.dispatchEvent(new KeyboardEvent('keydown', {code:k})), ku = k => window.dispatchEvent(new KeyboardEvent('keyup', {code:k}));
  for (const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']) ku(k);
  const p = game.player; if (p.moving || game.busy || game.ui.active) return 'wait';
  const t = window.__qt(game); if (!t) return 'none';
  const hop = game.guideHop(t); if (!hop) return 'nohop';
  const m = {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
  if (p.x === hop.x && p.y === hop.y) {
    // standing on an exit tile: push through it
    const w = game.world.def.warps.find(w => w.x === p.x && w.y === p.y);
    if (w) { kd(m[w.dir]); return 'warp'; }
    if (game.save.map === 'xaravgi' && hop.x === 22 && hop.y === 4) { kd('ArrowLeft'); setTimeout(()=>{ku('ArrowLeft'); kd('KeyZ'); setTimeout(()=>ku('KeyZ'),60)},80); return 'bus'; }
    return 'arrived';
  }
  { const dx = hop.x - p.x, dy = hop.y - p.y; if (Math.abs(dx)+Math.abs(dy) === 1 && !game.world.def.warps.some(w => w.x === hop.x && w.y === hop.y)) { kd(m[dx>0?'right':dx<0?'left':dy>0?'down':'up']); return 'adjacent'; } }
  const d = game.pathStep(p.x, p.y, hop.x, hop.y, p);
  if (!d) { const dx = hop.x - p.x, dy = hop.y - p.y; if (Math.abs(dx)+Math.abs(dy) === 1) { kd(m[dx>0?'right':dx<0?'left':dy>0?'down':'up']); return 'adjacent'; } return 'stuck'; }
  kd(m[d]); return 'step';
};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(GUIDE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        # expose questTarget through the game's own guide (drawGuide uses it); use guideHop on the computed target
        await pg.evaluate("void (window.__qt = (g) => g.__lastTarget)")
        async def key(k, n=1, ms=110):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        await key('Space'); await pg.wait_for_timeout(300)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await key('Space',1,130)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/60_guide_home.png')
        path=[]; last=None
        for i in range(900):
            stt = await pg.evaluate("[game.scene, !!game.ui.say, !!game.ui.choice]")
            if stt[0]=='brawl': await pg.evaluate("bot()"); await pg.wait_for_timeout(60); continue
            if stt[1] or stt[2]: await key('Space',1,120); continue
            r = await pg.evaluate("guideBot()")
            await pg.wait_for_timeout(90)
            pos = await pg.evaluate("game.save.map+':'+game.player.x+','+game.player.y")
            if pos != last: path.append(pos); last = pos
            if i == 25: await pg.screenshot(path='shots/61_guide_street.png')
            if r not in ('step','wait'): print(i, r, pos, await pg.evaluate("JSON.stringify([game.__lastTarget, game.__lastTarget && game.guideHop(game.__lastTarget), game.busy, game.scene])"))
            if r == 'arrived' or r == 'adjacent':
                await pg.wait_for_timeout(250); await key('KeyZ',1,250); break
            if r in ('stuck','nohop','none'): print('bot:', r, pos); break
        print('walked', len(path), 'tiles; end', path[-1] if path else None)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await key('Space',1,130)
        print('obj after Giorgio:', await pg.evaluate("game.flag('obj')"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
