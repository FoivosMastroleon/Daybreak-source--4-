import sys; from h import *
from playwright.async_api import async_playwright
import asyncio
W,H=int(sys.argv[1]),int(sys.argv[2])
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=await b.new_context(viewport={'width':W,'height':H},screen={'width':W,'height':H}); pg=await c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        await pg.add_init_script("window.__noAdapt=true;window.__pause=true;try{localStorage.setItem('xaravgi-gfx','cur')}catch{}")
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_function('!!window.game&&!!game.player',timeout=90000); await pg.evaluate("window.fr=async(n,ms=33)=>{for(let i=0;i<n;i++){game.lastTime=performance.now()-ms;game.frame(performance.now());await new Promise(r=>setTimeout(r,0))}};0")
        async def s(n,k=4,ms=33): await pg.evaluate(f"fr({k},{ms})"); await pg.screenshot(path=f'/tmp/v_{n}.jpg',type='jpeg',quality=80)
        await pg.evaluate("fr(10,60)"); await pg.keyboard.down('z'); await pg.evaluate("fr(2)"); await pg.keyboard.up('z'); await s('menu',12,60)
        await pg.evaluate("game.newSave();game.scene='world';game.ui.choice=game.ui.say=null;game.set('beganStory',1);game.busy=false;for(const k of ['metGiorgio','ch1Done'])game.set(k);0")
        print(await pg.evaluate("Object.keys(game.maps||{}).join()"))
        for m,x,y in (('home',5,6),('netcafe',6,6),('forest',12,12),('market',5,6),('sewers',10,10)):
            try: await pg.evaluate(f"game.pendingIntro=null;game.loadMap('{m}',{x},{y},'down');game.ui.say=null;0"); await s(m,6)
            except Exception as e: print(m,str(e)[:120])
        await pg.evaluate("game.loadMap('xaravgi',22,24,'down');game.loading={t:0.6,a:1,line:'A fine line about traffic.'};0"); await s('load',3); await pg.evaluate("game.loading=null;0")
        await pg.evaluate("game.busy=true;void game.filmFor(-1);0")
        for i in range(4): await s(f'film{i}',14,100)
        await pg.evaluate("game.cine&&(game.cine.skip=true);0")
        print('ERR',errs, await pg.evaluate("!!game.cine")); await b.close()
asyncio.run(m())
