import asyncio, sys
from playwright.async_api import async_playwright
ROUTE = int(sys.argv[1])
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

window.chaseBot = () => {
  const c = game.chase; const kd = k => window.dispatchEvent(new KeyboardEvent('keydown', {code:k})), ku = k => window.dispatchEvent(new KeyboardEvent('keyup', {code:k}));
  for (const k of ['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft']) ku(k);
  if (!c) return;
  const p = game.player, e = c.ent; if (p.moving) return;
  const d = game.pathStep(p.x, p.y, e.x, e.y, p);
  const m = {up:'ArrowUp',down:'ArrowDown',left:'ArrowLeft',right:'ArrowRight'};
  if (d) { kd('ShiftLeft'); kd(m[d]); }
};
"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(FAKE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def key(k, n=1, ms=110):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        shots = set()
        async def run(choices=None, maxt=1400, label=''):
            choices = list(choices or [])
            for t in range(maxt):
                st = await pg.evaluate("[game.scene, !!game.ui.choice, !!game.ui.say, game.busy, game.fade, !!game.chase]")
                if st[5]: await pg.evaluate("chaseBot()"); await pg.wait_for_timeout(60); continue
                if st[0]=='brawl':
                    if label and label not in shots and t>25: shots.add(label); await pg.screenshot(path=f'shots/r{ROUTE}_{label}.png')
                    await pg.evaluate("bot()"); await pg.wait_for_timeout(60); continue
                if st[1]:
                    idx = choices.pop(0) if choices else 0
                    await key('ArrowDown', idx, 70); await key('Space',1,140); continue
                if st[2]: await key('Space',1,100); continue
                if st[3] or st[4]>0: await pg.wait_for_timeout(70); continue
                return
        async def go(m, x, y, d, press='Space', choices=None, label='', boost=None):
            if boost: await pg.evaluate(f"void (game.save.party.forEach(f=>{{f.level=Math.max(f.level,{boost});}}), game.heal())")
            await pg.evaluate(f"void game.loadMap('{m}',{x},{y},'{d}')"); await pg.wait_for_timeout(250)
            if press in ('ArrowUp','ArrowDown','ArrowLeft','ArrowRight'):
                await pg.keyboard.down(press); await pg.wait_for_timeout(200); await pg.keyboard.up(press)
            else: await key(press,1,180)
            await pg.wait_for_timeout(150)
            await run(choices, label=label)
        async def st(tag):
            print(tag, await pg.evaluate("JSON.stringify({obj:game.flag('obj'), map:game.save.map, lv:game.save.party.map(f=>f.name+':'+f.level).join(','), m:game.save.money, w:+(game.save.wanted||0).toFixed(1)})"))
        await key('Space'); await pg.wait_for_timeout(300); await run()
        await pg.evaluate("""void (Object.assign(game.save.flags,{metGiorgio:true,hasLaptop:true,laptopDelivered:true,hasCloner:true,hasDolphin:true,toolsDelivered:true,ch1Done:true,beatBabis:true,beatFotis:true}), game.addTamaloo(), game.save.party.forEach(f=>f.level=8), game.heal())""")
        await go('home',1,2,'left',choices=[1]); await st('wake->ch2')
        await go('restaurant',12,4,'down'); await st('gioni rent')
        await go('xaravgi',16,17,'left'); await go('gyros',4,4,'up'); await go('cafe',8,3,'up',label='cafe'); await st('rent collected')
        await go('restaurant',12,4,'down'); await st('gun')
        await go('clubhouse',10,4,'up',choices=[0 if ROUTE==0 else 1]); await st('gun choice')
        await go('clubhouse',6,8,'down',press='ArrowDown'); await st('left clubhouse')
        await go('kormazSt',10,13,'down',press='ArrowDown',label='ambush'); await st('back to square')
        await go('home',1,2,'left',choices=[1]); await st('wake->ch2 end/ch3')
        await go('panorama',37,22,'right',label='runner'); await st('runner')
        await go('panorama',23,18,'up',choices=[1]); await st('petar')
        await go('petarSt',11,6,'up',press='ArrowUp',label='sofa',boost=11); await st('sofa scene')
        await go('xaravgi',17,33,'right'); await st('bino')
        await go('home',1,2,'left',choices=[2]); await st('slept till 22')
        await go('panorama',30,22,'right',label='binoDeal',boost=12); await st('deal')
        await go('home',1,2,'left',choices=[1]); await st('wake->ch5')
        await pg.screenshot(path=f'shots/r{ROUTE}_ch5_square.png')
        await go('xaravgi',17,12,'up',label='panaz1',boost=13); await go('xaravgi',17,18,'up'); await go('xaravgi',17,34,'up'); await st('panaz crews')
        await go('xaravgi',17,25,'up',label='karaflodemon',boost=15); await st('karaflodemon')
        if await pg.evaluate("game.shopC().open"): await go('shopC',4,4,'up')
        else: await go('xaravgi',4,29,'up',press='ArrowUp')
        await st('proof')
        await go('netcafe',12,2,'up',press='ArrowUp'); await st('office')
        await go('office',4,3,'up'); await st('drive')
        await go('office',4,6,'down',press='ArrowDown',label='morello',boost=16); await st('morello')
        await go('xaravgi',28,16,'up',press='ArrowUp',label='assault',boost=18); await st('assault outside')
        await go('xaravgi',28,15,'up',press='ArrowUp',label='chelo'); await st('che-lo')
        await go('restaurant',14,2,'up',press='ArrowUp',label='gioni',boost=20); await st('gioni')
        await pg.screenshot(path=f'shots/r{ROUTE}_after_gioni.png')
        await go('netcafe',6,4,'up',choices=[ROUTE]); await st('ending')
        print('flags', await pg.evaluate("Object.keys(game.save.flags).filter(k=>game.save.flags[k]).join(',')"))
        print('crew', await pg.evaluate("game.save.party.map(f=>f.name).join(',')"))
        print('errors', errs[:8])
        await b.close()
asyncio.run(main())
