# online: tips and the controls card, for the host and for the friend, each on his own
from co21 import two
from net_h import *
RESET="for(const t of __tips.TIPS)game.set('tip_'+t.id);delete window.__noTips;__tips.reset();0"
async def f(b):
    for w in PAGES: pass
    A,B=await two(b)
    ok('host: saw the card in the first scene',await A.E("!!game.flag('tip_card')"))
    await B.E("window.KEEP=1;delete game.save.flags.tip_card;0"); t=await B.until("!!game.card||!!game.flag('tip_card')",12); ok('friend: gets his own card',t is not None); await B.E(SKIP); ok('friend: and it closes',await B.until('!game.card&&!game.busy',8) is not None); await A.E(SKIP)
    for w in (A,B): await w.E("game.set('seenAvenue');0"); await w.E(RESET)
    await warp_all('xaravgi',22,20); await asyncio.sleep(3)
    for w in (A,B): print('at',await w.E("[game.save.map,game.coop.mapId(),game.world.def.id,game.busy,game.fade,game.world.def.objs.filter(o=>/bus/.test(o.t)).map(o=>o.t)].join()"))
    for w,o,n in ((A,B,'host'),(B,A,'friend')):
        for q in (A,B): await q.E(RESET)
        await w.E("delete game.save.flags.tip_bus;delete game.save.flags.tookBus;(()=>{const o=game.world.def.objs.find(o=>o.t==='busstop');for(let d=1;d<5;d++)if(!game.world.blocked(o.x+1,o.y+d,game.player)){const p=game.player;p.x=p.fx=o.x+1;p.y=p.fy=o.y+d;p.px=p.x*16;p.py=p.y*16;p.dir='up';if(p.f){p.f.x=p.px;p.f.y=p.py}break}})()")
        t=await w.until("__tips.on&&__tips.on.tip.id==='bus'",8); ok(n+': bus tip near the stop',t is not None,await w.E("[game.save.map,game.player.x,game.player.y,__tips.on&&__tips.on.tip.id].join()"))
        ok(n+': the other one does not get it',await o.E("!__tips.on"),await o.E("__tips.on&&__tips.on.tip.id"))
        ok(n+': he can still walk',await w.E("!game.busy&&!game.stopped"))
        t=await w.until("!__tips.on",20); ok(n+': it goes away by itself',t is not None); ok(n+': and is remembered',await w.E("!!game.flag('tip_bus')"))
        await w.E("void game.runScript(()=>__tips.controlsCard(game),'story');0"); t=await w.until("!!game.card",5); ok(n+': controls card',t is not None); await asyncio.sleep(1)
        ok(n+': the other one keeps playing',await o.E("game.scene==='world'&&!game.card"))
        await w.E("__input.down('a');setTimeout(()=>__input.up('a'),80);0"); t=await w.until("!game.card&&!game.busy",6); ok(n+': A closes it',t is not None); await asyncio.sleep(1)
    ok('nobody lost the connection',await A.E("game.coop.others.size")==1 and await B.E("game.coop.others.size")==1)
go(f)
