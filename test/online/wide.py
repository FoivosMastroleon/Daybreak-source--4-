# the picture in different shapes: python3 wide.py W H PREFIX
import sys; from h import *
from playwright.async_api import async_playwright
import asyncio
W,H,P=int(sys.argv[1]),int(sys.argv[2]),sys.argv[3]
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); c=await b.new_context(viewport={'width':W,'height':H},screen={'width':W,'height':H}); pg=await c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
        await pg.add_init_script("window.__noAdapt=true;window.__pause=true;try{localStorage.setItem('xaravgi-gfx','cur')}catch{}")
        await pg.goto('file:///home/claude/xaravgi/dist/index.html'); await pg.wait_for_function('!!window.game&&!!game.player',timeout=90000); await pg.evaluate("window.fr=async n=>{for(let i=0;i<n;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,0))}};0")
        async def s(n,k=8): await pg.evaluate(f"fr({k})"); await pg.screenshot(path=f'/tmp/w_{P}_{n}.jpg',type='jpeg',quality=80)
        await s('title',10); await pg.evaluate("game.newSave();game.scene='world';game.ui.choice=null;game.set('beganStory',1);game.busy=false;game.set('obj','Go to BYTE ME, across Pluto St from the square.');for(const k of ['metGiorgio','ch1Done'])game.set(k);game.loadMap('xaravgi',22,24,'down');game.save.time=13*60;0"); await s('street',30)
        await pg.evaluate("game.busy=true;void game.say('(You look at the square. The square looks at you. Somebody is selling a bicycle that is definitely not his.)','Marco');game.ui.say&&(game.ui.say.chars=999);0"); await s('say',10); await pg.evaluate("game.ui.say=null;void game.ask('Where do we go?',['THE SQUARE','GRAND AVENUE','NOWHERE'],'Driver');0"); await pg.evaluate("fr(4)"); await pg.evaluate("game.ui.say&&(game.ui.say.chars=999);0"); await s('ask',10); await pg.evaluate("game.ui.say=game.ui.choice=null;game.busy=false;0")
        await pg.evaluate("void game.openMenu?.();0"); await pg.evaluate("fr(4)"); print('pause',await pg.evaluate("!!game.pause"))
        if not await pg.evaluate("!!game.pause"): await pg.evaluate("__input.down('start');0"); await pg.evaluate("fr(3)"); await pg.evaluate("__input.up('start');0"); await pg.evaluate("fr(3)")
        for t in (sys.argv[4].split(',') if len(sys.argv)>4 else ('game','map','items','crew','people','respect','jobs','settings','controls')):
            await pg.evaluate(f"game.pause&&(game.pause.go?game.pause.go('{t}'):game.pause.tab='{t}');0"); await s('m_'+t,3)
        await pg.evaluate("game.pause=null;game.ui.toasts=[];game.busy=false;game.set('ch1Done');0"); await s('street2',10)
        await pg.evaluate("game.loading=0;void game.startBattle([['goon',8],['junkie',6]],'TEST',0,[],{});0"); await pg.evaluate("fr(60)"); print('scene',await pg.evaluate("game.scene")); await pg.evaluate("game.ui.say=null;0"); await s('fight',30)
        print('ERR',errs, await pg.evaluate("[document.getElementById('screen').getBoundingClientRect().width,document.getElementById('screen').getBoundingClientRect().height,innerWidth,innerHeight,document.body.className].join()")); await b.close()
asyncio.run(m())
