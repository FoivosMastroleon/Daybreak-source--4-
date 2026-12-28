"""no strip, loading screen, the controls card, button names, tips"""
import sys,json; sys.path.insert(0,'/home/claude')
from mt_h import *
bad=[]
def ok(c,t):
    P(('  ok  ' if c else '  BAD ')+t)
    if not c: bad.append(t)
async def f(g):
    E=g.E; pg=g.pg
    ok(await E("!document.getElementById('help')&&!/2nd controller/.test(document.body.innerText)"),'no strip'); r=await E("(()=>{const b=document.getElementById('screen').getBoundingClientRect();return JSON.stringify([innerWidth,innerHeight,Math.round(b.width),Math.round(b.height)])})()"); q=json.loads(r); ok(abs(q[0]-q[2])<6 and abs(q[1]-q[3])<9,'the picture fills the page '+r)
    ok(await E("__pads.used"),'Xbox names before anybody touches anything')
    await setup(g); await g.go('home',3,3,14); await E("game.busy=false;delete window.__noTips;game.runScript(()=>__tips.controlsCard(game));st(.8)"); await g.shot('card1',1,hud=True); await E("tap('x',.1);st(.3)"); await g.shot('card2',1,hud=True); ok(await E("game.card.kb"),'X: the keyboard'); await E("tap('a',.1);st(.4)"); ok(await E("!game.card&&!game.busy"),'A starts')
    await pg.keyboard.press('KeyT',delay=60); await E("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}));window.dispatchEvent(new KeyboardEvent('keyup',{code:'KeyF'}));0"); ok(not await E("__pads.used"),'keyboard touched: keyboard names'); await E("__pads.last=true;0")
    # menu pages
    for i in range(6):
        await E("(()=>{game.busy=false;if(!game.pause){game.openPause?game.openPause('controls'):0}})()")
        if not await E("!!game.pause"): await E("tap('start',.1);st(.5)")
        await E(f"game.pause.go('controls');game.pause.idx.controls={i};game.flag('tip_bus')||['bus','map','save','hurt','jobs','grab'].forEach(k=>game.set('tip_'+k));0"); await g.shot(f'ctl{i}',1,hud=True)
    await E("tap('b',.1);st(.5)"); await E("for(const k in game.save.flags)if(k.startsWith('tip_'))delete game.save.flags[k];0")
    async def tip(id,js,secs=2,where=None):
        await E("for(const t of __tips.TIPS)game.set('tip_'+t.id);delete game.save.flags['tip_%s'];game.busy=false;game.ui.toasts=[];__tips.reset();0"%id); await E(js); await E(f"st({secs})"); on=await E("__tips.on?__tips.on.tip.id:''"); ok(on==id,f'tip {id}: {on}'); return on==id
    await g.go('xaravgi',22,20,14); await E("game.set('metGiorgio');game.save.flags.obj='x';0")
    await tip('map',"__tips.walked=6;0"); await tip('move',"__tips.walked=30;0"); await tip('goal',"__tips.walked=80;0"); await tip('save',"game.save.flags.playSecs=500;0")
    await tip('bus',"(()=>{delete game.save.flags.tookBus;const o=game.world.def.objs.find(o=>o.t==='busstop');for(let d=1;d<5;d++)if(!game.world.blocked(o.x+1,o.y+d,game.player)){at(o.x+1,o.y+d,'up');break}})()"); await g.shot('tip_bus',2,hud=True)
    await tip('car',"(()=>{delete game.save.flags.driveTut;const v=game.world.vehicles.find(v=>v.kind==='car');at(Math.floor(v.x/16),Math.floor(v.y/16)+1,'up')})()")
    await tip('hurt',"game.save.party[0].hp=5;0"); await tip('bench',"(()=>{const o=game.world.def.objs.find(o=>o.t==='bench');at(o.x,o.y+1,'up')})()"); await E("game.save.party[0].hp=999;0")
    await tip('ladder',"(()=>{delete game.save.flags.ladderHint;const o=game.world.def.objs.find(o=>o.t==='ladder');at(o.x,o.y+1,'up')})()"); await tip('wanted',"game.save.wanted=1.4;0"); await E("game.save.wanted=0")
    await tip('gear',"game.save.bag.kevlar=1;0"); await tip('crystal',"delete game.save.flags.enchTip;game.save.bag.moonglass=2;0"); await tip('skill',"game.save.party[0].level=20;0"); await tip('respect',"game.save.respect=12;__tips.walked=60;0",8)
    await tip('jobs',"(()=>{game.set('ch1Done');game.set('ch2Start');const L=__HOOKS.giverIds(game),e=game.world.ents.find(e=>L.includes(e.id));window.JB=[L,e&&e.id];if(e){e.hidden=false;at(e.x+2,e.y,'left')}})()",3); P(await E('JSON.stringify(JB)'))
    await tip('witness',"(()=>{const e=game.world.ents.find(e=>e.def&&e.def.ped!==undefined&&!e.hidden)||game.world.ents.find(e=>e.def);if(e.def.ped===undefined)e.def.ped=5;e.hidden=false;e.x=e.fx=game.player.x+2;e.y=e.fy=game.player.y;e.px=e.x*16;e.py=e.y*16;e.callT=20})()",.6)
    await E("game.set('fights',9);game.runScript(()=>game.startBattle([['hooligan',5]],undefined,0,[],{}));st(4)"); await tip('grab',"game.busy=true;0"); await g.shot('tip_grab',2,hud=True); await tip('special',"game.busy=true;game.brawl.bodies[0].meter=100;0",.5)
    await g.pg.keyboard.press('KeyT'); P('BAD: '+str(bad) if bad else 'ALL FINE')
run(f,w=1000,h=740,gfx='cur')
