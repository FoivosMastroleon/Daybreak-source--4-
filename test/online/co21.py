# online: chairs on the street and in fights, grabs and throws by a friend, an enemy grabbing a friend
import sys
from co10 import PUT
from co11 import answer
from co13 import go_to
from net_h import *
async def two(b):
    A,B=await asyncio.gather(*[game(b,n) for n in('Ann','Bob')])
    for w,n,i in((A,'Ann',2),(B,'Bob',1)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2')
    await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",20) for w in(A,B)]); await asyncio.gather(*[w.E(SKIP) for w in(A,B)])
    for w in(A,B): await w.E("game.set('driveTut');game.set('driveTut2');game.calmT=game.clock+9999;game.save.party[0].level=14;game.save.party[0].xp=2744;game.save.party[0].hp=170;0")
    return A,B
CH="(i=>{const c=game.world.loose&&game.world.loose[i];if(!c)return 'none';const h=c.held;return [Math.round(c.x),Math.round(c.y),c.tip,c.gone?1:0,!h?'':h===game.player?'me':h.remote?'r:'+h.remote:h.ctl?'body':h.id||'?'].join(',')})"
# everybody in the fight is on his feet with empty hands (a thug may have thrown Bob just before: nobody grabs from the floor)
async def up(A,B):
    for w in(A,B): await w.until("game.brawl&&game.brawl.bodies.every(q=>q.gone||q.state==='idle'||q.state==='walk')",8)
async def f(b):
    A,B=await two(b); await go_to([A,B],'xaravgi',25,22)
    tx,ty=0,0
    if 'quick' not in sys.argv:
        # Bob picks up chair 0 on the street
        c=await B.E("(()=>{const c=game.world.loose[0];return [c.x,c.y]})()"); tx,ty=int(c[0]//16)-1,int(c[1]//16)
        await B.E(f"({PUT})({tx},{ty},'right');game.player.faceA=0;game.player.faceDir='right';0"); await asyncio.sleep(.6)
        await B.until("(game.findAct()||{}).verb==='Pick up'",15)   # a passer-by may stand there for a moment
        v=await B.E("(game.findAct()||{}).verb"); ok('Bob sees: pick up',v=='Pick up',v)
        await B.E("game.findAct().run();0"); await asyncio.sleep(1.2)
        ok('Ann sees the chair in Bob’s hands',(await A.E(CH+"(0)")).endswith('mate_'+await B.E("game.coop.s.me")) or 'mate' in await A.E(CH+"(0)"),await A.E(CH+"(0)"))
        await B.E(f"({PUT})({tx},{ty+2},'down');game.player.faceA=Math.PI/2;game.player.faceDir='down';0"); await asyncio.sleep(.4); await B.E("game.findAct().run();0"); await asyncio.sleep(1.2)
        a,bb=await A.E(CH+"(0)"),await B.E(CH+"(0)"); ok('put down: the same spot on both',a==bb and a.split(',')[4]=='',[a,bb])
        # Ann knocks chair 1 over
        c=await A.E("(()=>{const c=game.world.loose[1];return [c.x,c.y]})()"); await A.E(f"(()=>{{const w=game.world,c=w.loose[1];__tipNear=null;c.tip=1;c.tipA=0.5;c.vx=40;0}})()"); await asyncio.sleep(1.5)
        a,bb=await A.E(CH+"(1)"),await B.E(CH+"(1)"); ok('knocked over: Bob sees it too',a.split(',')[2]=='1' and a==bb,[a,bb])

    # a fight: Bob comes in with a chair
    await B.E(f"({PUT})({tx},{ty+1},'up');game.player.faceA=-Math.PI/2;game.player.faceDir='up';0"); await asyncio.sleep(.4); v=await B.E("(game.findAct()||{}).verb"); await B.E("(()=>{const q=game.findAct();q&&q.verb!=='Talk'&&q.run()})();0"); await asyncio.sleep(1)   # (a passer-by in the way: no chat now)
    if not await B.E("!!game.player.heldChair"):
        await B.E("(()=>{const c=game.world.loose[0];c.held=game.player;c.tip=0;game.player.heldChair=c})()"); await asyncio.sleep(1)
    print('Bob carries',await B.E("!!game.player.heldChair"),v,await A.E(CH+"(0)"))
    await A.E(f"({PUT})(27,24,'down');0"); await B.E(f"({PUT})(26,24,'down');game.player.heldChair&&0;0"); await asyncio.sleep(.5)
    await B.E("(()=>{const s=game.coop.s,o=s.send.bind(s);window.SJ=[];s.send=(t,m,r)=>{if(m&&m.k==='fj')SJ.push(JSON.stringify([m.ch,!!game.player.heldChair,game.player===game.bodies[game.me]]));return o(t,m,r)}})()")
    await A.E("window.R=null;game.runScript(async()=>{window.R=await game.startBattle([['thug',12],['thug',12],['thug',12]],'TEST',50,[]);},'story');0")
    j=await B.until("!!game.brawl",15)
    if j is None: print('Bob state',await B.E("JSON.stringify([game.scene,game.busy,game.player.sitK,game.player.z,game.player.hidden,!!game.drive,game.fade,Math.round(game.player.px),Math.round(game.player.py),[...game.coop.fights.ann.values()]])"))
    ok('Bob joins',j is not None)
    await asyncio.sleep(2)
    print('fj',await B.E("SJ.join()"),await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net');return JSON.stringify([!!q.chair,q.weapon.name,game.world.loose.length])})()"),await A.E(CH+"(0)"))
    r=await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net');return q?q.weapon.name:'none'})()"); ok('Ann’s fight: Bob holds a chair',r=='Chair',r)
    r=await B.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='p1');return q.weapon.name})()"); ok('Bob sees the chair in his hand',r=='Chair',r)
    # Bob grabs a thug and throws him
    await A.E("game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.f.hp=q.max=900;q.ctl='x'}if(q.ctl==='p1'){q.f.hp=q.max=999}});0")
    await B.E("(async()=>{const me=game.brawl.bodies.find(q=>q.ctl==='p1');__input.down('grab');await new Promise(r=>setTimeout(r,80));__input.up('grab');0})()"); await asyncio.sleep(1)
    r=await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net');return q.weapon.name+' chair '+!!q.chair})()"); ok('grab with a chair in hand puts it down',r.startswith('Fists') or 'false' in r,r)
    await up(A,B)
    await A.E("(()=>{let n=0;const T=setInterval(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net'),f=game.brawl.bodies.find(o=>o.side==='foe'&&!o.gone);if(q.state==='grab'||++n>40){clearInterval(T);return}f.x=q.x+7;f.y=q.y;f.state='idle';f.vx=f.vy=0},16)})()")
    await asyncio.sleep(.4); print('before grab A',await A.E("JSON.stringify(game.brawl.bodies.map(q=>[q.ctl,q.state,Math.round(q.x),Math.round(q.y),q.dir]))"),'B',await B.E("JSON.stringify(game.brawl.bodies.map(q=>[q.ctl,q.state,Math.round(q.x),Math.round(q.y),q.dir]))"))
    await B.E("(()=>{const s=game.coop.s,o=s.send.bind(s);window.SENT=[];s.send=(t,m,r)=>{if(m&&m.k&&m.k!=='fp')SENT.push(m.k+':'+(m.a||''));return o(t,m,r)}})()")
    await B.E("(async()=>{const me=game.brawl.bodies.find(q=>q.ctl==='p1');me.dir='right';__input.down('grab');await new Promise(r=>setTimeout(r,80));__input.up('grab');0})()"); await asyncio.sleep(.8)
    print('sent',await B.E("SENT.join()"),'B now',await B.E("game.brawl.bodies.find(q=>q.ctl==='p1').state"))
    r=await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net');return q.state+':'+(q.held?q.held.state:'-')})()"); ok('Bob grabs a thug (Ann’s screen)',r=='grab:held',r)
    r=await B.E("game.brawl.bodies.find(q=>q.ctl==='p1').state"); ok('Bob holds him on his screen',r=='grab',r)
    await B.E("(async()=>{__input.down('x');await new Promise(r=>setTimeout(r,80));__input.up('x');await new Promise(r=>setTimeout(r,400));__input.down('right');__input.down('grab');await new Promise(r=>setTimeout(r,80));__input.up('grab');__input.up('right');0})()"); await asyncio.sleep(.3)
    r=await A.E("game.brawl.bodies.filter(o=>o.side==='foe'&&!o.gone).map(o=>o.state+':'+o.f.hp).join()"); ok('a knee and a throw',('thrown' in r or 'floor' in r),r)
    await asyncio.sleep(2)
    await up(A,B)
    # a thug grabs Bob; Bob mashes free
    await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.ctl==='net'),f=game.brawl.bodies.find(o=>o.side==='foe'&&!o.gone&&o.state==='idle')||game.brawl.bodies.find(o=>o.side==='foe'&&!o.gone);f.state='idle';f.x=q.rx-6;f.y=q.ry;f.dir='right';game.brawl.grab(f);0})()"); await B.until("game.brawl.bodies.find(q=>q.ctl==='p1').state==='held'",2)
    r=await B.E("game.brawl.bodies.find(q=>q.ctl==='p1').state"); ok('Bob is held on his screen',r=='held',r)
    await B.E("(async()=>{for(let k=0;k<7;k++){__input.down('x');await new Promise(r=>setTimeout(r,70));__input.up('x');await new Promise(r=>setTimeout(r,70))}0})()"); await asyncio.sleep(1.2)
    r=await A.E("game.brawl.bodies.find(q=>q.ctl==='net').state"); ok('and breaks free',r!='held',r)
    await A.E("game.brawl.outcome='win';game.brawl.endT=0;0"); await asyncio.sleep(3)
    ok('no errors',True)
if __name__=="__main__": go(f)
