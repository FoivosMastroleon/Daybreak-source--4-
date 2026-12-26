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

window.guideBot = () => {
  const kd = k => window.dispatchEvent(new KeyboardEvent('keydown', {code:k})), ku = k => window.dispatchEvent(new KeyboardEvent('keyup', {code:k}));
  for (const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight']) ku(k);
  const p = game.player; if (p.moving || game.busy || game.ui.active) return 'wait';
  const hop = game.guideTile(); if (!hop) return game.__lastTarget ? 'nohop' : 'none';
  const m = {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
  if (p.x === hop.x && p.y === hop.y) {
    // standing on an exit tile: push through it
    const w = game.world.def.warps.find(w => w.x === p.x && w.y === p.y);
    if (w) { kd(m[w.dir]); return 'warp'; }
    if (game.save.map === 'xaravgi' && hop.x === RM.x('xaravgi',22) && hop.y === RM.y('xaravgi',4)) { kd('ArrowLeft'); setTimeout(()=>{ku('ArrowLeft'); kd('KeyZ'); setTimeout(()=>ku('KeyZ'),60)},80); return 'bus'; }
    return 'arrived';
  }
  { const dx = hop.x - p.x, dy = hop.y - p.y; if (Math.abs(dx)+Math.abs(dy) === 1 && !game.world.def.warps.some(w => w.x === hop.x && w.y === hop.y)) { kd(m[dx>0?'right':dx<0?'left':dy>0?'down':'up']); return 'adjacent'; } }
  let gx = hop.x, gy = hop.y;
  const ctr = game.world.def.objs.find(o => o.t === 'counter' && o.y === hop.y + 1 && hop.x >= o.x && hop.x < o.x + (o.w||1));
  if (ctr) { gy = hop.y + 2; if (p.x === gx && p.y === gy) { kd('ArrowUp'); return 'adjacent'; } }
  const d = game.pathStep(p.x, p.y, gx, gy, p);
  if (!d) { const dx = hop.x - p.x, dy = hop.y - p.y; if (Math.abs(dx)+Math.abs(dy) === 1) { kd(m[dx>0?'right':dx<0?'left':dy>0?'down':'up']); return 'adjacent'; } return 'stuck'; }
  kd(m[d]); return 'step';
};
"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox', '--disable-webgl', '--disable-3d-apis'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(GUIDE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        import sys, os
        if len(sys.argv) > 2 and os.path.exists('/home/claude/bot_save.json'):
            await pg.add_init_script("localStorage.setItem('xaravgi-save-v2', " + repr(open('/home/claude/bot_save.json').read()) + ")")
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        # expose questTarget through the game's own guide (drawGuide uses it); use guideHop on the computed target
        await pg.evaluate("void (window.__qt = (g) => g.__lastTarget)")
        async def key(k, n=1, ms=110):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        await key('Space'); await pg.wait_for_timeout(300)
        for i in range(400):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await key('Space',1,130)
        await pg.wait_for_timeout(300)
        await pg.screenshot(path='shots/60_guide_home.png')
        await pg.evaluate("void (window.__res=[], (()=>{ const o = game.startBattle.bind(game); game.startBattle = async (...a) => { const r = await o(...a); window.__res.push(a[1]+':'+r+':L'+game.save.party[0].level+':hp'+game.save.party.map(f=>f.hp).join(',')); return r; }; })())")
        ch2=False; path=[]; last=None; dlg=0; lastfl=-1; lastprog=0; stuckN=0
        for i in range(int(__import__('sys').argv[1])):
            stt = await pg.evaluate("[game.scene, !!game.ui.say, !!game.ui.choice, !!game.cine]")
            if stt[3]: await key('Enter',1,300); continue
            if stt[0]=='brawl': await pg.evaluate("bot()"); await pg.wait_for_timeout(60); continue
            if stt[1] or stt[2]:
                dlg += 1
                if dlg % 200 == 0: print('DLG', i, await pg.evaluate("JSON.stringify([game.ui.say, game.ui.choice, game.save.map, game.player.x, game.player.y])"))
                await key('Space',1,120); continue
            dlg = 0
            r = await pg.evaluate("guideBot()")
            await pg.wait_for_timeout(90)
            pos = await pg.evaluate("game.save.map+':'+game.player.x+','+game.player.y")
            if pos != last: path.append(pos); last = pos
            if i == 25: await pg.screenshot(path='shots/61_guide_street.png')
            if not ch2 and await pg.evaluate("!!game.drive && !game.busy"): await pg.evaluate("void (game.drive.speed = 0, game.exitVehicle())")
            fl = await pg.evaluate("Object.keys(game.save.flags).filter(k=>game.save.flags[k]).length")
            if fl != lastfl: lastfl = fl; lastprog = i; print(i, 'flags', fl, str(await pg.evaluate("game.flag('obj')"))[:70])
            if i - lastprog > 700: print('STALL', pos, r, await pg.evaluate("JSON.stringify([game.__lastTarget, game.busy, game.ui.active, game.scene, game.player.moving, !!game.chase, game.fade, game.player.t, game.player.speed, game.player.x, game.player.y, game.player.fx, game.player.fy, game.player.z, game.player.jumpT])")); await pg.screenshot(path='shots/69_stall.png'); break
            if False: print(i, r, pos, await pg.evaluate("JSON.stringify([game.__lastTarget, game.__lastTarget && game.guideHop(game.__lastTarget), game.busy, game.scene])"))
            if r == 'arrived' or r == 'adjacent':
                await pg.wait_for_timeout(200)
                if await pg.evaluate("game.save.map==='home' && game.player.y<=3 && game.player.x<=1"):
                    night = await pg.evaluate("!!(game.flag('ch4Deal') && !game.flag('ch4Done'))")
                    await key('KeyZ',1,300)
                    for _ in range(10):
                        if await pg.evaluate("!!game.ui.choice"): break
                        await key('KeyZ',1,200)
                    if night: await key('ArrowDown',2,150)
                    await key('KeyZ',1,300)
                else:
                    await key('KeyZ',1,250)
            stuckN = (stuckN + 1) if r == 'stuck' else 0
            if (r == 'stuck' and stuckN > 60) or r in ('nohop','none'): print(await pg.evaluate("(() => { const w = game.world, p = game.player, o = []; for (let y=p.y-7;y<=p.y+5;y++) { let s=''; for (let x=p.x-6;x<=p.x+14;x++) s += x===p.x&&y===p.y?'@':w.entAt(x,y)?'E':x<0||y<0||x>=w.w||y>=w.h?'_':w.solid[y*w.w+x]?'S':w.blocked(x,y,p)?'b':'.'; o.push(s); } o.push('hop ' + JSON.stringify(game.guideHop(game.__lastTarget)) + ' last ' + JSON.stringify(game.__lastTarget)); const h = game.guideHop(game.__lastTarget); if (h) o.push('step ' + game.pathStep(p.x,p.y,h.x,h.y,p) + ' hopblocked ' + w.blocked(h.x,h.y,p) + ' ent ' + (w.entAt(h.x,h.y)||{}).id); o.push('drive ' + !!game.drive + ' busy ' + game.busy + ' mv ' + p.moving + ' cars ' + JSON.stringify(w.activeCars().map(c=>[c.x/16|0,c.y/16|0,c.stopT]))); o.push('edges ' + ['up','down','left','right'].map(d=>w.edgeBlocked(p.x,p.y,d))); return o.join('\\n'); })()")); print('bot:', r, pos, await pg.evaluate("JSON.stringify(game.__lastTarget)")); await pg.screenshot(path='shots/69_stall.png'); break
        print('walked', len(path), 'tiles; end', path[-1] if path else None)
        for i in range(60):
            if not await pg.evaluate("game.busy || game.ui.active"): break
            await key('Space',1,130)
        print('flags', await pg.evaluate("JSON.stringify(game.save.flags)"), 'lvl', await pg.evaluate('game.save.party[0].level'))
        open('/home/claude/bot_save.json','w').write(await pg.evaluate("JSON.stringify(game.save)"))
        print('fights', await pg.evaluate("JSON.stringify(window.__res)"))
        print('obj:', await pg.evaluate("game.flag('obj')"))
        print('errors', errs)
        await b.close()
asyncio.run(main())
