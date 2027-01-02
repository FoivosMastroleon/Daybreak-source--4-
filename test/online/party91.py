# 9.1: Follow the Bass. Which door and when, how it gets louder, the garden, the dance, the cake, the police and the cellar; alone and for a guest
from net_h import *
from co21 import two, go_to
from surp91 import BOT
OPEN="(f=>{const p=game.player;game.runScript(()=>f(game,game.world.ents.find(e=>e.id==='x')||null),'free');return 1})"
async def nights(w):
    r=await w.E("""(()=>{const P=__party,C=__near.city(game.maps).l,cave=C.get('mountain'),out={},near=[];let n=0,twice=0;for(let d=1;d<=400;d++){const s=P.spotOf(d);if(P.isNight(game,d))n++;if(s===P.spotOf(d-1))twice++;out[s.map]=(out[s.map]||0)+1}
      for(const s of P.SPOTS){const c=C.get(s.map);near.push(Math.hypot(c.x+s.x-cave.x-41,c.y+s.y-cave.y-33))}return {n,twice,out,near:Math.round(Math.min(...near))}})()""")
    ok('every door gets its nights, never the same one twice running, none near the cave',len(r['out'])>=7 and r['twice']==0 and r['near']>=46 and r['n']>200,r)
    bad_=await w.E("(()=>{const l=[];for(const s of __party.SPOTS){const m=game.maps[s.map],o=m.objs.find(o=>o.t==='lonedoor'&&o.x===s.x&&o.y===s.y);if(!o)l.push(s.map);else if(s.map!=='lake')o.shut||l.push('open '+s.map)}return l})()"); ok('a red door stands in all of them',not bad_,bad_)
async def begin(A,ws):
    """tonight, ten o'clock; everybody near the door"""
    await A.E("(()=>{const P=__party;game.set('ch1Done');const d=Math.floor(game.save.time/1440)+1;game.save.time=d*1440+22*60;game.set('ptForce',P.nightOf(game));0})()"); await asyncio.sleep(1)
    return await A.E("(()=>{const s=__party.spotOf(__party.nightOf(game));return [s.map,s.x,s.y]})()")
SELF="game.coop?game.coop.mapId():game.save.map"
async def to(w,m,x,y,d='up'): await w.until("!game.busy&&game.fade===0",10); await w.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'{d}'),'must');0"); await w.until(f"({SELF})==='{m}'&&!game.busy&&game.fade===0",12); await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.dir='{d}';p.moving=false;p.faceA=undefined;return 0}})()"); await asyncio.sleep(.5)
async def press(w,verb):
    for _ in range(12):
        v=await w.E("(()=>{const a=game.findAct();return a&&!game.busy?a.verb:''})()")
        if v==verb: await w.E("game.findAct().run();0"); return True
        await asyncio.sleep(.25)
    return ok('the button says '+verb,False,v)
# dances by itself: every arrow in the ring
DANCE="(k=>{clearInterval(window.__dn);window.__dn=setInterval(()=>{const D=__trance.D,b=__psy.beat;if(!D.on)return;for(const n of D.notes)if(!n.hit&&Math.abs(n.b-b)<.16&&!n.p){n.p=1;if(Math.random()>k)continue;const q=['left','down','up','right'][n.d];__input.down(q);setTimeout(()=>__input.up(q),50)}},15);0})"
async def inside(w,tag,shots=False):
    """w stands in the garden and has his hands free"""
    await w.E("LOG.length=0;PICK.length=0;game.save.party[0].hp=20;0"); await to_in(w,23,16,'up'); await press(w,'Talk') if False else None
    await w.E("PICK.push(0);__scripts.ptHost(game,null).then(()=>window.__h=1);0"); await w.until("window.__h===1",15); ok(tag+'cake',await w.E("game.save.party[0].hp>60&&game.flag('ptAte')===__party.nightOf(game)"),await w.E("[game.save.party[0].hp,LOG.slice(-3)]"))
    k=await w.E("(()=>{const e=game.world.ents.filter(e=>!e.hidden&&/^ptr\\d/.test(e.id));return e.map(e=>e.id)})()"); ok(tag+'one guest of honor',len(k)==1,k)
    m0=await w.E("[game.save.money,game.save.respect]"); await w.E(DANCE+"(.97)"); await w.E("PICK.length=0;PICK.push(0);(async()=>{const e=game.world.ents.find(e=>e.id==='%s');await game.runScript(()=>__scripts.ptRival(game,e),'free')})();0"%k[0]); t=await w.until("__trance.D.on",15)
    if shots: await asyncio.sleep(6); await w.shot('party_dance')
    await w.until("!__trance.D.on",60); await w.until("!game.busy",20); m1=await w.E("[game.save.money,game.save.respect]"); ok(tag+'danced, and won the collection',t is not None and m1[0]>m0[0]+80 and m1[1]>=m0[1]+3,(m0,m1,await w.E("[__trance.D.ok,__trance.D.n]")))
async def to_in(w,x,y,d='up'): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.dir='{d}';p.moving=false;p.faceA=undefined}})()"); await asyncio.sleep(.3)
async def solo(b):
    w=await game(b,'solo',store={'daybreak-city':'parts'} if 'parts' in sys.argv else None); await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','metGiorgio','tip_card','driveTut','driveTut2'])game.set(k);game.save.party[0].level=14;game.loadMap('xaravgi',22,20,'down');game.fade=game.fadeTarget=0;game.calmT=game.clock+99999;0})()"); await asyncio.sleep(1); await w.E(SKIP); await w.E(BOT)
    if 'second' in sys.argv: return await second(w)
    await nights(w); m,x,y=await begin(w,[w]); print('   tonight:',m,x,y)
    # louder on the way
    dirs=[]
    for d in (38,26,14,5,1):
        n=await w.E(f"(()=>{{const C=__near.city(game.maps).l,c=C.get('{m}'),X=c.x+{x},Y=c.y+{y};let b=null,bd=1.5;for(const q of C.values()){{if(q.id==='mountain')continue;const g=game.maps[q.id].ground;for(let yy=2;yy<q.h-2;yy++)for(let xx=2;xx<q.w-2;xx++){{if(!'psr.d'.includes(g[yy][xx]))continue;const e=Math.abs(Math.hypot(q.x+xx-X,q.y+yy-Y-1)-{d});if(e<bd){{bd=e;b=[q.id,xx,yy]}}}}}}return b}})()")
        if not n: continue
        await to(w,*n); await asyncio.sleep(1); dirs.append([d,*await w.E("[+__psy.near.toFixed(2),Math.round(__party.P.dist)]")])
    ok('the nearer, the louder',len(dirs)>=3 and all(a[1]<b[1] for a,b in zip(dirs,dirs[1:])),dirs); ok('the message came',bool(await w.E("game.flag('ptTold')===__party.nightOf(game)&&LOG.some(l=>/FOLLOW THE BASS/.test(l))")),await w.E("LOG.slice(-3)"))
    ok('the song of the cave, only the bass of it',await w.E("(()=>{const c=__score.cue;return !!c&&c.id==='losing'&&c.lp<1100})()"),await w.E("__score.cue")); await w.shot('party_door')
    await w.E("PICK.push(0);0"); await press(w,'Knock'); await w.until("game.save.map==='garden'&&!game.busy",25); ok('in the garden',await w.E("game.save.map")=='garden'); await asyncio.sleep(1); await w.shot('party_in',4); ok('now all of the song',await w.E("__score.cue.id==='losing'&&!__score.cue.lp"))
    await inside(w,'alone: ',True); await to_in(w,16,16); await w.shot('party_mid',3)
    # the police: once out through the cellar, once not
    await w.E("__party.P.late=999;0"); t=await w.until("!!__party.raid(game)",4); await asyncio.sleep(7); await to_in(w,23,9,'right'); await w.shot('party_raid',3); c=await w.E("game.world.ents.filter(e=>e.id.startsWith('ptcop')&&!e.hidden).length"); ok('the police come, and the guests run',t is not None and c==2 and await w.E("game.world.ents.some(e=>/^ptd/.test(e.id)&&(e.moving||e.hidden))"),c)
    await w.E("game.player.heldChair=null;0"); await to_in(w,27,8,'up'); await press(w,'Climb'); await w.until("game.save.map==='home'&&!game.busy",15); ok('out through the cellar, into your own closet',await w.E("game.save.map")=='home'); ok('the music stays there',await w.until("!__psy.on",1) is not None)
    await to(w,m,x,y+1); await asyncio.sleep(.5); ok('that door is done for tonight',not await w.E("__psy.on")); await w.E("LOG.length=0;0"); await press(w,'Knock'); await asyncio.sleep(1.5); ok('tape on the door','tape' in ' '.join(await w.E("LOG")) or m=='lake',await w.E("LOG")); await w.until("!game.busy",10)
    if 'first' not in sys.argv: await second(w)
async def second(w):
    # another night: caught
    m,x,y=await begin(w,[w]); await to(w,m,x,y+1); await w.E("PICK.length=0;PICK.push(0);0"); await press(w,'Knock'); await w.until("game.save.map==='garden'&&!game.busy",15); await asyncio.sleep(.5); await to_in(w,10,19); await w.E("game.save.money=500;game.set('ptWon',__party.nightOf(game));__party.P.late=999;0"); t=await w.until("game.save.money===440",45); await w.until("game.save.map!=='garden'&&!game.busy",15); ok('caught: a fine, and out of the door',t is not None and await w.E("game.save.map")==m,(t,await w.E("[game.save.map,game.save.money]")))
    # the morning throws you out
    await begin(w,[w]); m,x,y=await w.E("(()=>{const s=__party.spotOf(__party.nightOf(game));return [s.map,s.x,s.y]})()"); await to(w,m,x,y+1); await w.E("PICK.length=0;PICK.push(0);0"); await press(w,'Knock'); await w.until("game.save.map==='garden'&&!game.busy",15); await w.E("game.save.time+=7.2*60;0"); await w.until("game.save.map!=='garden'&&!game.busy",15); ok('at five it is over',await w.E("game.save.map")==m,await w.E("game.save.map"))
async def online_(b):
    A,B=await two(b); await go_to([A,B],'xaravgi',22,20)
    for w in(A,B): await w.E("window.__noTips=1;for(const k of ['ch1Done','metGiorgio'])game.set(k);0"); await w.E(BOT)
    H=A if await A.E("game.coop.host") else B; G=B if H is A else A; m,x,y=await begin(H,[H,G]); await asyncio.sleep(1); s=await G.E("(()=>{const s=__party.spotOf(__party.nightOf(game));return [s.map,s.x,s.y,__party.on(game)]})()"); ok('both have the same door',s==[m,x,y,True],(s,[m,x,y]))
    # the guest goes alone: he runs the garden himself
    await to(G,m,x,y+1); await asyncio.sleep(1); ok('the guest hears it',await G.E("__psy.near>.5"),await G.E("__psy.near")); await G.E("PICK.length=0;PICK.push(0);0"); await press(G,'Knock'); await G.until("game.coop.mapId()==='garden'&&!game.busy",25); await asyncio.sleep(1.5); ok('the guest is in the garden, and dancers are there',await G.E("game.coop.mapId()==='garden'&&game.world.ents.filter(e=>!e.hidden&&/^ptd/.test(e.id)).length>=8"),await G.E("game.world.ents.filter(e=>!e.hidden).map(e=>e.id)"))
    await inside(G,'the guest: '); ok('the host still has his to win',await H.E("game.flag('ptWon')!==__party.nightOf(game)")) 
    # the host comes too; the police come for both
    await to(H,m,x,y+1); await H.E("PICK.length=0;PICK.push(0);0"); 
    if not await H.E("!!__party.raid(game)"): await press(H,'Knock')
    await H.until("game.coop.mapId()==='garden'&&!game.busy",25); await asyncio.sleep(1.5); ok('both in the garden',await H.E("(game.world.mates||[]).filter(m=>!m.hidden).length")==1); await G.shot('party_two',3)
    for w in(H,G): await w.E("__party.P.late=999;0")
    t=await G.until("!!__party.raid(game)",6); await asyncio.sleep(6.5); ok('both see the police',t is not None and all([await w.E("game.world.ents.filter(e=>!e.hidden&&e.id.startsWith('ptcop')).length")==2 for w in(H,G)]),[await w.E("game.world.ents.filter(e=>!e.hidden&&e.id.startsWith('ptcop')).length") for w in(H,G)])
    for w in(H,G): await to_in(w,27,8,'up')
    for w in(H,G): await w.E("game.player.heldChair=null;0")
    await asyncio.gather(*[press(w,'Climb') for w in(H,G)]); await asyncio.gather(*[w.until("game.coop.mapId()==='home'&&!game.busy",15) for w in(H,G)]); ok('both got away',all([await w.E("game.coop.mapId()")=='home' for w in(H,G)]),[await w.E("game.coop.mapId()") for w in(H,G)])
async def f(b):
    if 'online' not in sys.argv: await solo(b)
    if 'solo' not in sys.argv: await online_(b)
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
