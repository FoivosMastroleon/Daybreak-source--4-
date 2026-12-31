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
        pg = await b.new_page(viewport={'width':760,'height':640})
        await pg.add_init_script(FAKE)
        errs=[]; pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.on('console', lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_timeout(1200)
        async def key(k, n=1, ms=120):
            for i in range(n): await pg.keyboard.press(k); await pg.wait_for_timeout(ms)
        async def run(choices=None, maxt=900, label=''):
            choices = list(choices or [])
            fights = 0
            for t in range(maxt):
                st = await pg.evaluate("[game.scene, !!game.ui.choice, !!game.ui.say, game.busy, game.fade]")
                if st[0]=='brawl':
                    if fights==0 and label: await pg.screenshot(path=f'shots/ch1_{label}_fight.png')
                    fights += 1
                    await pg.evaluate("bot()"); await pg.wait_for_timeout(70); continue
                if st[1]:
                    idx = choices.pop(0) if choices else 0
                    await key('ArrowDown', idx, 80); await key('Space',1,150); continue
                if st[2]: await key('Space',1,110); continue
                if st[3] or st[4]>0: await pg.wait_for_timeout(80); continue
                return
        async def talk(m, x, y, d, choices=None, label=''):
            await pg.evaluate(f"void game.loadMap('{m}',{x},{y},'{d}')"); await pg.wait_for_timeout(250)
            await key('Space',1,200)
            await run(choices, label=label)
            if label: await pg.screenshot(path=f'shots/ch1_{label}.png')
        async def status(tag):
            print(tag, await pg.evaluate("JSON.stringify({obj:game.flag('obj'), money:game.save.money, wanted:+(game.save.wanted||0).toFixed(2), party:game.save.party.map(f=>f.name+':'+f.level+':'+f.hp), time:Math.floor(game.save.time/60)%24})"))
        await key('Space'); await pg.wait_for_timeout(300); await run()
        await status('start')
        await talk('xaravgi',39,37,'up',[0],'tamaloo'); await status('tamaloo')
        # NET ZONE: walk in from the door so the dealers spot us
        await pg.evaluate("void game.loadMap('netcafe',6,8,'up')"); await pg.wait_for_timeout(200)
        for i in range(4):
            await pg.keyboard.down('ArrowUp'); await pg.wait_for_timeout(240); await pg.keyboard.up('ArrowUp'); await run(label='netcafe' if i==0 else '')
        print('before giorgio', await pg.evaluate("JSON.stringify({scene:game.scene,busy:game.busy,ui:game.ui.active,fade:game.fade,map:game.save.map,ents:game.world.ents.map(e=>[e.id,e.x,e.y,e.hidden,e.busy])})"))
        await pg.evaluate("void game.loadMap('netcafe',6,4,'up')"); await pg.wait_for_timeout(250)
        print('facing', await pg.evaluate("JSON.stringify({p:[game.player.x,game.player.y,game.player.dir], e: game.world.entAt(6,3) && game.world.entAt(6,3).id, fol: game.follower && [game.follower.x,game.follower.y]})"))
        await key('Space',1,300)
        print('after space', await pg.evaluate("JSON.stringify({busy:game.busy, say: game.ui.say && game.ui.say.text})"))
        await run(); await status('giorgio1')
        raise SystemExit
        await talk('xaravgi',21,11,'up',[0],'laptop'); await status('laptop')
        await talk('netcafe',6,4,'up'); await status('delivered')
        await talk('home',1,2,'left',[1]); await status('slept')
        print('shop open', await pg.evaluate("JSON.stringify(game.shopC())"))
        await talk('shopC',4,4,'up',[2],'shopC'); await status('cloner')
        await talk('xaravgi',16,23,'down',[0],'kid'); await status('dolphin')
        print('kid pos', await pg.evaluate("(e=>[e.x,e.y])(game.npc('kid1'))"))
        await talk('netcafe',6,4,'up',None,'tools'); await status('tools')
        await talk('xaravgi',5,14,'right',None,'morello'); await status('bag')
        await talk('restaurant',12,4,'down',None,'gioni'); await status('gioni')
        print('flags', await pg.evaluate("JSON.stringify(game.save.flags)"))
        # police at 2 stars
        await pg.evaluate("void (game.save.wanted=2.5, game.loadMap('xaravgi',30,20,'up'), game.copT=0)"); await pg.wait_for_timeout(2500)
        print('cops', await pg.evaluate("game.world.ents.filter(e=>e.id.startsWith('cop')).map(e=>[e.x,e.y])"))
        await pg.screenshot(path='shots/ch1_cop_spawn.png')
        for i in range(60):
            if await pg.evaluate("game.busy"): break
            await pg.wait_for_timeout(200)
        await run(label='police'); await status('after police')
        print('errors', errs[:5])
        await b.close()
asyncio.run(main())
