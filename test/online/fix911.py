# 9.1.1: the tuner for slow hands, a "not today" that lasts, nobody in a hedge; alone and for a guest.   fix911.py [solo|online]
from net_h import *
from co21 import two, go_to
from surp91 import BOT
from party91 import to, press
# somebody who sees everything a third of a second late, and lets go of the stick late too
SLOW="(()=>{const H=[];clearInterval(window.__sl);window.__sl=setInterval(()=>{const w=__tune,i=__input;if(!w.on){H.length=0;i.up('left');i.up('right');return}H.push(w.to-w.x);const d=H.length>11?H[H.length-12]:0;i.up('left');i.up('right');if(d>.13)i.down('right');else if(d<-.13)i.down('left')},30);0})()"
# somebody who holds one way and never lets go until he hits the end, and then the other way
BLIND="(()=>{let k='right';clearInterval(window.__sl);window.__sl=setInterval(()=>{const w=__tune,i=__input;i.up('left');i.up('right');if(!w.on)return;if(w.x>.98)k='left';if(w.x<-.98)k='right';i.down(k)},30);0})()"
MAST="(i=>{const r=__outback.RELAY[i],o=game.maps.flats.objs.find(o=>o.id===r.id);return [o.x,o.y+1]})"
ASKS="(()=>{window.ASK=[];const a=game.ask.bind(game);game.ask=(t,...r)=>{ASK.push(t);return a(t,...r)};return 0})()"
PUNK="(()=>{const e=game.world.ents.find(e=>e.id==='punk');return e&&!e.hidden?[e.x,e.y]:null})()"
OLD="(()=>{game.set('beatPunk');game.rm('beatPunk').t=game.save.time-20*1440;delete game.rm('beatPunk').no;game.calmT=0;return game.rematchIn({flag:'beatPunk'})})()"
STAND="(()=>{const e=game.world.ents.find(e=>e.id==='punk'),p=game.player;e.def.spin=false;e.dir='down';p.x=p.fx=e.x;p.y=p.fy=e.y+2;p.px=p.x*16;p.py=p.y*16;p.moving=false;return 0})()"
async def tuner(w,tag,i,bot,name):
    await w.E(bot); x,y=await w.E(MAST+f"({i})"); await to(w,'flats',x,y,'up'); await w.E("game.set('sfGo');game.set('beatSf1');0"); await press(w,'Tune'); await w.until("__tune.on",25); t=await w.until(f"!!game.flag('sf_r{i+1}')",25); ok(f'{tag}{name}: mast {i+1}, {i+1} to find',t is not None and t<4+5*(i+1),t); await w.until("!game.busy",20)
async def no(w,tag,others=()):
    """he asks once, you say no; he never comes again, whoever walks by, until you go to him"""
    for p in (w,*others): await p.E("PICK.length=0;LOG.length=0;0"); await p.E(ASKS)
    ok(tag+'he is ready for a rematch',await w.E(OLD)==0); await w.E("game.coop?.persist?.();PICK.push(1);0"); await w.E(STAND); t=await w.until("ASK.some(q=>/^Rematch/.test(q))&&!game.busy",15); ok(tag+'he walks up and asks',t is not None,await w.E("ASK"))
    await asyncio.sleep(1); n=await w.E("ASK.length")
    for days in (0,1,9):
        for p in (w,*others): await p.E(f"if(!game.coop||game.coop.host)game.save.time+={days}*1440;game.calmT=0;0")
        await asyncio.sleep(.6)
        for p in (w,*others): await p.E(STAND)
        await asyncio.sleep(3)
    ok(tag+'"not today" lasts, also ten days later',await w.E("ASK.length")==n and not await w.E("!!game.brawl"),await w.E("ASK"))
    for p in others: ok(tag+'nobody else is asked either',await p.E("ASK.length")==0,await p.E("ASK"))
    await w.E("PICK.push(0);(()=>{const e=game.world.ents.find(e=>e.id==='punk');game.runScript(()=>game.talk(e),'free')})();0"); t=await w.until("!!game.brawl",25); ok(tag+'you go to him and say FIGHT: a fight',t is not None,await w.E("[ASK,LOG.slice(-3)]"))
    await w.E("(()=>{const b=game.brawl;if(b){b.outcome='win';b.endT=0}})()"); await w.until("!game.brawl&&!game.busy",25); ok(tag+'after that he starts counting days again',await w.E("game.rm('beatPunk').no===undefined&&game.rematchIn({flag:'beatPunk'})>0"),await w.E("JSON.stringify(game.rm('beatPunk'))"))
async def f(b):
    if 'online' not in sys.argv:
        w=await game(b,'solo'); await w.until("!!game.ui.choice",20); await w.E("window.__noTips=1;game.ui.choice=null;game.debugStart?game.debugStart():0;(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','ch2Start','metGiorgio','driveTut','driveTut2'])game.set(k);game.save.party[0].level=14;game.loadMap('flats',24,24,'up');game.fade=game.fadeTarget=0;game.save.time=1440*40+12*60;0})()"); await asyncio.sleep(1); await w.E(BOT)
        bad_=await w.E("""(()=>{const out=[],S=new Set(['hedge','bush','car','bin','dumpster','lamp','fence','vending']);for(const id in game.maps){const m=game.maps[id];if(m.indoor)continue;for(const n of m.npcs){const o=m.objs.find(o=>S.has(o.t)&&o.x===n.x&&o.y===n.y);if(o)out.push(id+' '+n.id+' in '+o.t)}}const X=game.maps.xaravgi,at=(t,x,y)=>X.objs.some(o=>o.t===t&&o.x===x&&o.y===y);for(const x of [13,14,15,16,20,21,22,23])if(!at('hedge',x,10))out.push('no hedge '+x);for(const x of [17,18,19,24,25])if(at('hedge',x,10))out.push('hedge in the way '+x);for(const x of [14,21])if(!at('bench',x,11))out.push('bench '+x);return out})()"""); ok('nobody stands in a hedge, and the square looks like the square',not bad_,bad_)
        await tuner(w,'alone: ',0,SLOW,'slow hands'); await tuner(w,'alone: ',1,BLIND,'holds and never lets go'); await tuner(w,'alone: ',2,SLOW,'slow hands')
        await w.E("clearInterval(window.__sl);0"); await to(w,'xaravgi',17,30,'up'); await no(w,'alone: '); await w.pg.close()
    if 'solo' not in sys.argv:
        A,B=await two(b); await go_to([A,B],'flats',24,24)
        for w in(A,B): await w.E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','metGiorgio'])game.set(k);0"); await w.E(BOT)
        H=A if await A.E("game.coop.host") else B; G=B if H is A else A; await H.E("game.save.time=1440*40+720;0"); await asyncio.sleep(1)
        # everybody tunes his own: both turn a needle, the guest starts
        await H.E(BLIND); await G.E(SLOW); x,y=await G.E(MAST+"(0)"); await to(H,'flats',x+1,y,'up'); await to(G,'flats',x,y,'up'); await G.E("game.set('sfGo');game.set('beatSf1');0"); await asyncio.sleep(1); await press(G,'Tune'); t=await G.until("__tune.on",25); await asyncio.sleep(.2); await G.shot('fix911_guest',2)
        t=await H.until("!!game.flag('sf_r1')",45); ok('online: both tune, and it counts for both',t is not None and await G.until("!!game.flag('sf_r1')",8) is not None,t)
        for w in(H,G): await w.E("clearInterval(window.__sl);0"); await w.until("!game.busy",20)
        await go_to([H,G],'xaravgi',17,30); await asyncio.sleep(1); await no(G,'the guest: ',(H,)); await asyncio.sleep(2); ok('online: the host knows the same',await H.E("game.rm('beatPunk').no===undefined&&game.rematchIn({flag:'beatPunk'})>0"),await H.E("JSON.stringify(game.rm('beatPunk'))"))
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
