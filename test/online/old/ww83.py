# a wide window, and the names of the keyboard instead of the controller; the kiosk; the lobby
import sys
from strip import *
tag=sys.argv[1]
F="game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,450));"
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,16)
    async def s(n,js):
        r=await E("(async()=>{"+js+";"+F+"})().catch(e=>String(e))"); 
        if r: P(n+' '+str(r)[:200])
        await g.shot(f'u_{n}_{tag}',1,hud=True)
    await E("__dev.run(game,'gear');__dev.run(game,'bag');game.save.money=640;0")
    await s('kiosk',"void game.runScript(()=>game.shop(Object.keys(game.save.bag).slice(0,7),'Kiosk'));await st(1);return game.ui.choice&&game.ui.choice.opts.join()")
    await E("(async()=>{for(let i=0;i<10&&(game.ui.active||game.busy);i++){tap('b',.05);await st(.3)}})()")
    await g.page.set_viewport_size({'width':1280,'height':640}) if hasattr(g,'page') else await g.pg.set_viewport_size({'width':1280,'height':640})
    await E("(async()=>{window.dispatchEvent(new Event('resize'));await st(.3)})()")
    await s('w_hud',"await st(.3);game.ui.toast('RESPECT +3')")
    await s('w_game',"game.pause;void game.runScript(()=>game.openPause('game'));await st(.6)")
    await s('w_map',"game.pause.go('map');await st(.4)")
    await s('w_items',"game.pause.go('items');await st(.4)")
    await s('w_set',"game.pause.go('settings');game.pause.idx.settings=8;await st(.4)")
    await s('w_people',"game.pause.go('people');await st(1)")
    await g.pg.set_viewport_size({'width':820,'height':606}); await E("(async()=>{window.dispatchEvent(new Event('resize'));await st(.3)})()")
    P(await E("(()=>{try{localStorage.setItem('x','1')}catch(e){}const p=(window.__pads||game.pads);return typeof p})()"))
    await E("(async()=>{for(let i=0;i<10&&(game.ui.active||game.pause);i++){tap('b',.05);await st(.3)};game.pause=null})()")
    await E("(async()=>{void game.runScript(()=>game.openPause('controls'));await st(.4);game.pause.idx.controls=4;await st(.1);tap('right',.05);await st(.2);tap('right',.05);await st(.2)})()")
    await s('k_controls',"return game.pause.rows&&0")
    await s('k_items',"game.pause.go('items');await st(.3)")
    await s('k_map',"game.pause.go('map');await st(.3);tap('right',.05);await st(.3)")
    await E("(async()=>{for(let i=0;i<10&&(game.ui.active||game.pause);i++){tap('b',.05);await st(.3)}})()")
    await E("game.openLobby&&game.openLobby('home');0"); await E("new Promise(r=>setTimeout(r,900))"); await g.pg.screenshot(path='/home/claude/xaravgi/shots3d/u_lobby_'+tag+'.jpg',type='jpeg',quality=88)
run(f)
