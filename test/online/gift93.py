# 9.3: the card of the secret party. Stamps, glow sticks, the mirror-ball suit, the board that glows; an old save with wins on it; what a friend sees. Names: solo, online
import sys
import json
from net_h import *
from co21 import two, go_to
from surp91 import BOT
from party91 import to, to_in, press, solo as _s
MATE="[...game.coop.others.values()][0]"
GEARS="JSON.stringify([game.save.party[0].gear||{},game.save.gearBag||{}])"
IT="(w=>{for(const [o,it] of game.r3d.insts)if(w(o))return [!!it.k.mirror,!!it.specks&&it.specks.visible,!!it.trail&&it.trail.l.length,it.board?it.board.userData.v:-1];return null})"
async def night(w,n): await w.E("(async()=>{game.save.time=1440*%d+23*60;0})()"%(10+n))
async def inside(w): await w.E("game.runScript(()=>game.warp('garden',16,16,'up'),'must');0"); await w.until("game.save.map==='garden'&&!game.busy&&game.fade===0",12)
async def solo(b):
    w=await game(b,'solo'); await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','metGiorgio','tip_card','driveTut','driveTut2'])game.set(k);game.save.party[0].level=14;game.loadMap('xaravgi',22,20,'down');game.fade=game.fadeTarget=0;game.calmT=game.clock+99999;0})()"); await asyncio.sleep(1); await w.E(BOT)
    ok('no party yet: nothing in the menu',await w.E("__party.cardLine(game)")is None)
    await night(w,0); await w.E("game.set('ptIn');0"); ok('the menu says what comes first',(await w.E("__party.cardLine(game)")).startswith('0 of 1'),await w.E("__party.cardLine(game)")); await inside(w)
    for n,(a,c) in enumerate((('glowsticks','acc'),(None,None),('sk_mirror','skin'),(None,None),('board',None),(None,None)),1):
        await w.E("PICK.length=0;PICK.push(0);LOG.length=0;game.set('ptWins',%d);void game.runScript(()=>__party.gifts(game));0"%n); await asyncio.sleep(.4); await w.until("!game.busy",25); G=json.loads(await w.E(GEARS))
        if a=='board': ok('5 stamps: the board glows, and it is his',await w.E("game.flag('skb')&&game.flag('skGlow')&&game.flag('skDeck')===4"))
        elif a: ok(f'{n} stamps: {a}, and he wears it',G[0].get(c)==a and not G[1].get(a),G)
        else: ok(f'{n} stamps: nothing new',await w.E("LOG.length")==0,await w.E("LOG"))
    ok('card full',await w.E("__party.cardLine(game)")=='6, card full'); await w.E("void game.runScript(()=>__party.gifts(game));0"); await asyncio.sleep(1); ok('nothing twice',await w.E("game.flag('ptGift')")==3 and not json.loads(await w.E(GEARS))[1].get('sk_mirror'))
    await w.E("__party.showCard(game,3);game.set('ptWins',3);0"); await asyncio.sleep(1.2); await w.shot('gift_card',3)
    # a save from before: four wins and no card. He gets it when he comes in, or when he talks to her
    await w.E("game.save.party[0].gear={};game.save.gearBag={};for(const k of ['ptGift','skGlow','skb','skDeck'])delete game.save.flags[k];game.set('ptWins',4);PICK.length=0;PICK.push(3,1,1);0"); await w.E("void game.runScript(()=>__SCRIPTS.ptHost(game,null));0"); await asyncio.sleep(.4); await w.until("!game.busy",30); G=json.loads(await w.E(GEARS)); ok('an old save with four wins: both things, in the bag',G[1].get('glowsticks')==1 and G[1].get('sk_mirror')==1 and await w.E("game.flag('ptGift')")==2 and not await w.E("game.flag('skb')"),(G,await w.E("LOG.slice(-4)")))
    # on the screen
    await to(w,'xaravgi',24,40,'right'); await w.E("game.devGod=true;game.hitCdT=game.clock+1e6;game.save.time=1440*20+23*60;game.save.party[0].gear={skin:'sk_mirror',acc:'glowsticks'};game.set('skb');game.set('skGlow');game.set('skDeck',4);0"); await asyncio.sleep(.5)
    NP="game.r3d.renderer.info.programs.length"; await w.E("game.blind=false;game.save.party[0].gear={};0"); await w.until("!game.r3d.cast?.length",20); await asyncio.sleep(3); p0=await w.E(NP); await w.E("game.save.party[0].gear={skin:'sk_mirror',acc:'glowsticks'};0"); await asyncio.sleep(1)
    LEFT="game.r3d.scene.children.filter(o=>o.renderOrder===4||o.children?.some(c=>c.renderOrder===4)).length"; n0=await w.E(LEFT)
    await w.E("(async()=>{game.blind=false;__skate.toggle(game);__input.down('right');await new Promise(r=>setTimeout(r,900))})()"); await w.shot('gift_ride',6); v=await w.E(IT+"(o=>o===game.player)"); ok('mirrors, lights on the ground, a trail, the right board',bool(v) and v[0] and v[1] and v[2]>3 and v[3]==4,v)
    mine=await w.E(f"(()=>{{const R=game.r3d.renderer,N=R.info.programs.slice({p0}),it=game.r3d.insts.get(game.player),out=[];for(const r of [it.k.root,it.specks,it.trail&&it.trail.mesh,it.board])r&&r.traverse(o=>{{for(const m of [o.material].flat())if(m&&N.includes(R.properties.get(m).currentProgram))out.push([m.type,!!m.map,m.vertexColors])}});return out}})()"); ok('no new shaders for any of it (that would be a hitch)',not mine,mine)
    await w.E("__input.up('right');__skate.toggle(game);game.save.party[0].gear={};0"); await asyncio.sleep(.4); await w.shot('gift_off',3); n=await w.E(LEFT); v=await w.E(IT+"(o=>o===game.player)"); ok('all of it is gone again',n<=n0 and v==[False,False,False,-1],(n0,n,v))
    await w.E("game.runScript(()=>game.warp('baths',20,6,'up'),'must');0"); await asyncio.sleep(1.5); await w.E("game.set('skOpen');game.set('skDrill');PICK.length=0;PICK.push(0,1);void game.runScript(()=>__SCRIPTS.skOllieIn(game,null));0"); await asyncio.sleep(.4); await w.until("!game.busy",20); ok('Ollie paints it',await w.E("game.flag('skDeck')")==1,await w.E("LOG.slice(-3)"))
    await w.E("game.set('ptWins',4);0"); await w.E("window.PM=game.openPause?1:0;0"); await w.pg.close()
async def online_(b):
    A,B=await two(b); await go_to([A,B],'xaravgi',24,40); H=A if await A.E("game.coop.host") else B; G=B if H is A else A
    for w in (A,B): await w.E("window.__noTips=1;game.devGod=true;game.hitCdT=game.clock+1e6;for(const k of ['ch1Done','metGiorgio'])game.set(k);0"); await w.E(BOT)
    await H.E("game.save.time=1440*12+23*60;0"); await asyncio.sleep(3)
    for w in (A,B): await w.until("!game.busy&&!game.cine",30)   # (the phone rings the first time you're out)
    await asyncio.sleep(1.5)
    for w in (A,B): await w.until("!game.busy&&!game.cine",30)
    for w,o,n in ((G,H,'the guest'),(H,G,'the host')):
        await w.E("PICK.length=0;PICK.push(0,0);game.set('ptWins',5);void game.runScript(()=>__party.gifts(game));0"); await asyncio.sleep(.5); await w.until("!game.busy",30); await asyncio.sleep(1); ok(n+': everything on the card is his',await w.E("game.save.party[0].gear.skin==='sk_mirror'&&!!game.flag('skGlow')"),await w.E(GEARS))
        ok('and only his',not await o.E("game.save.party[0].gear?.skin==='sk_mirror'&&!game.flag('ptGift')") and (w is H or not await o.E("game.flag('ptGift')||game.flag('skb')||(game.save.gearBag||{}).sk_mirror")),await o.E(GEARS))
        await go_to([A,B],'xaravgi',24,40); await asyncio.sleep(2.5); await o.E("game.blind=false;__party.SHOW.t=0;0"); await asyncio.sleep(2); await o.until(f"!{MATE}.b.hidden&&Math.abs({MATE}.b.px-game.player.px)<99",15); await w.E("(async()=>{__skate.toggle(game);__input.down('right');await new Promise(r=>setTimeout(r,450));__input.up('right')})()"); await asyncio.sleep(.25)
        v=await o.E(IT+f"(o=>o==={MATE}.b)"); ok('the friend sees the suit, the lights, the board and its trail',bool(v) and v[0] and v[1] and v[2]>0 and v[3]==4,(v,await o.E(f"[{MATE}.b.px,{MATE}.b.py,{MATE}.b.skate,{MATE}.b.hidden,game.player.px]"),await w.E("[game.busy,game.player.skate,game.player.px,game.coop.mapId()]"))); await o.shot('gift_friend',2); await w.E("game.player.skate&&__skate.toggle(game);0"); await o.E("game.blind=true;0")
async def f(b):
    if 'online' not in sys.argv: await solo(b)
    if 'solo' not in sys.argv: await online_(b)
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
