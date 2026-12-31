from playwright.async_api import async_playwright
import asyncio
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=await b.new_page(viewport={'width':1520,'height':856},screen={'width':1520,'height':856})
        await pg.add_init_script("window.__noAdapt=true;window.__pause=true;try{localStorage.setItem('xaravgi-gfx','cur')}catch{}")
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_function('!!window.game&&!!game.player',timeout=90000); await pg.evaluate("window.fr=async n=>{for(let i=0;i<n;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,0))}};0")
        await pg.evaluate("game.newSave();game.scene='world';game.ui.choice=game.ui.say=null;game.set('beganStory',1);for(const k of ['metGiorgio','ch1Done'])game.set(k);game.busy=false;game.loadMap('avenue',30,9,'down');game.save.time=20*60+30;0")
        for i,(m,x,y) in enumerate((('avenue',30,9),('xaravgi',30,30),('lantern',14,14))):
            await pg.evaluate(f"game.pendingIntro=null;game.loadMap('{m}',{x},{y},'down');game.save.time=20*60+30;game.ui.say=null;game.busy=true;0"); await pg.evaluate("fr(25)"); await pg.evaluate("document.getElementById('screen').style.opacity=0;0"); await pg.screenshot(path=f'/tmp/b{i}.jpg',type='jpeg',quality=88); await pg.evaluate("document.getElementById('screen').style.opacity=1;0")
        await b.close()
asyncio.run(m())
