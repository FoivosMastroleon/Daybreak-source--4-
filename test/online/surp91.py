# 9.1: things that just happen in the street: each kind from its beginning to its end, alone (solo) and with a friend who does it (online). Names after it: only these kinds
from net_h import *
from co21 import two, go_to
BOT="""(()=>{window.PICK=[];window.LOG=[];let last=null;clearInterval(window.__bot);window.__bot=setInterval(()=>{const u=game.ui,b=u.barkMsg;if(b&&b!==window.__lb){window.__lb=b;LOG.push('~'+b.who+': '+b.text)}for(const t of u.toasts||[]){if(!t.__l){t.__l=1;LOG.push('['+(t.text||t.msg||t.s)+']')}}
 if(u.choice){if(u.choice!==last){last=u.choice;LOG.push('? '+u.choice.opts.join(' / '));const c=u.choice;setTimeout(()=>{c.idx=PICK.length?PICK.shift():0;__input.down('a');setTimeout(()=>__input.up('a'),40)},120)}}else if(u.say){if(u.say!==last){last=u.say;LOG.push((u.say.who||'')+': '+(u.say.text||u.say.full||''))}__input.down('a');setTimeout(()=>__input.up('a'),30)}},90);0})()"""
ST="(()=>{const q=__surprise.S.ev;return q?q.kind+' '+q.st:''})()"
# the one who only watches stands at the end of the street the scene is not at (a dog that runs into him is caught by him)
AWAY="(()=>{const l=game.world.ents.filter(e=>!e.hidden&&e.id.startsWith('ev_')),p=game.player;if(game.save.map!=='xaravgi'||game.busy||!l.length)return 0;const m=(x,y)=>Math.min(...l.map(e=>Math.hypot(e.x-x,e.y-y)));if(m(p.x,p.y)>5)return 0;const [x,y]=m(22,33)>m(22,20)?[22,33]:[22,20];p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.moving=false;return 1})()"
HOLD="(()=>{const g=game;return JSON.stringify({try:window.__go,clock:+g.clock.toFixed(1),t:__surprise.S.ev&&+__surprise.S.ev.t.toFixed(1),busy:g.busy,scene:g.scene,cine:!!g.cine,fade:g.fade,pause:!!g.pause,ui:g.ui.active,choice:g.ui.choice&&g.ui.choice.opts,say:g.ui.say&&g.ui.say.text,brawl:!!g.brawl,wanted:g.wanted,map:g.save.map,at:[g.player.x,g.player.y],hp:g.save.party[0].hp,log:(window.LOG||[]).slice(-3)})})()"
WHY="(()=>{const q=__surprise.S.ev,p=game.player;return JSON.stringify([q?[q.kind,q.st,+q.t.toFixed(1)]:0,game.flag('evR'),[p.x,p.y],game.world.ents.filter(e=>e.id.startsWith('ev_')).map(e=>[e.id.split('_')[2],e.x,e.y,!!e.hidden,!!e.busy])])})()"
# next to somebody of the scene, looking at him, and press the button
TALK="(r=>{const e=game.world.ents.find(e=>!e.hidden&&e.id.startsWith('ev_')&&e.id.split('_')[2]===r),p=game.player,w=game.world;if(!e||game.busy)return '';const s=[[0,1,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']].find(([a,b])=>!w.blocked(e.x+a,e.y+b,p));if(!s)return '';p.x=p.fx=e.x+s[0];p.y=p.fy=e.y+s[1];p.px=p.x*16;p.py=p.y*16;p.dir=s[2];p.faceA=undefined;p.moving=false;const a=game.findAct();if(a&&a.verb==='Talk'){a.run();return 'talk'}return a?a.verb:'none'})"
TOUCH="(r=>{const e=game.world.ents.find(e=>!e.hidden&&e.id.startsWith('ev_')&&e.id.split('_')[2]===r),p=game.player;if(!e)return 0;p.x=p.fx=e.x;p.y=p.fy=e.y;p.px=e.px+6;p.py=e.py;p.moving=false;return 1})"
PLAN={'thief':('run',TOUCH,'thief',[0]),'dog':('run',TOUCH,'dog',[0]),'tourist':('ask',TALK,'lost',[0]),'drunk':('ask',TALK,'man',[0]),'drivers':('fight',TALK,'a',[1]),'groom':('ask',TALK,'man',[0])}
async def scene(A,w,k,tag,hour):
    """A runs the street, w does it"""
    await A.E(f"(()=>{{const t=game.save.time;game.save.time=Math.floor(t/1440)*1440+1440+{hour}*60;__surprise.S.next=999;0}})()"); await A.until("!game.busy&&game.fade===0",8); await w.E("LOG.length=0;PICK.length=0;game.save.money=500;0"); m0=await w.E("[game.save.money,game.save.respect]")
    for _ in range(14):
        if await A.E(f"__surprise.begin('{k}')"): break
        await asyncio.sleep(1)
    else: return ok(tag+k+' begins',False,await A.E("game.world.ents.filter(e=>!e.hidden).length"))
    st,how,who,picks=PLAN[k]; t=None
    for go_ in range(4):   # a scene gives up by itself when they can't get to you through the traffic (9.1.0 too: about one in five on the avenue). Then the next one has to come
        if go_ and await A.until(f"__surprise.begin('{k}')",14) is None: break
        t=await A.until(f"{ST}==='{k} {st}'||{ST}===''||/ (off|end)$/.test({ST})",26); t=t if await A.E(f"{ST}==='{k} {st}'") else None
        if t is not None: break
        await A.E(f"window.__go={go_+1};0"); await A.until("!__surprise.S.ev",45)
    ok(tag+k+' comes to you',t is not None,(t,await A.E(ST),None if t is not None else await A.E(HOLD))); 
    if t is None: return
    if k=='drivers': await asyncio.sleep(1.2)
    if w is not A: await A.E("(()=>{const p=game.player;p.x=p.fx=22;p.y=p.fy=33;p.px=352;p.py=528})()")   # he only watches: nobody runs into him
    if w is not A: await w.until(f"game.world.ents.some(e=>!e.hidden&&e.id.startsWith('ev_{k}_{who}'))",6)
    if k in SHOTS_: await w.shot('surp_'+k+('_o' if w is not A else ''))
    await w.E(f"PICK.push(...{json.dumps(picks)});window.__n0=LOG.filter(l=>l[0]!=='~'&&l[0]!=='[').length;0")
    for _ in range(80):
        if w is not A: await A.E(AWAY)
        await w.E(how+f"('{who}')"); await asyncio.sleep(.25)
        if await w.E("game.busy||LOG.filter(l=>l[0]!=='~'&&l[0]!=='[').length>__n0"): break
    ok(tag+k+' can be done something about',await w.E("game.busy||LOG.filter(l=>l[0]!=='~'&&l[0]!=='[').length>__n0"),(await w.E("LOG.slice(-3)"),await A.E(WHY),await w.E(WHY))); 
    for _ in range(60):
        if await w.E("!!game.brawl"): await w.E("(()=>{const b=game.brawl;b.outcome='win';b.endT=0;0})()")
        if not await w.E("game.busy"): break
        await asyncio.sleep(.5)
    if k=='thief':
        ok(tag+'the bag is in your hand',bool(await w.E("!!__surprise.bag")),await w.E("LOG.slice(-4)")); await A.until(f"{ST}==='thief wait'",8); await w.E("PICK.push(0);0")
        for _ in range(20):
            await w.E(TALK+"('owner')"); await asyncio.sleep(.3)
            if await w.E("game.busy"): break
        await w.until("!game.busy",20)
    if k=='groom':
        t=await A.until("__surprise.S.ev&&!!__surprise.S.ev.d.b",45); ok(tag+'she comes after him',t is not None,(t,await A.E(ST)))
        if t is not None:
            await w.E("PICK.push(1);0")
            for _ in range(20):
                await w.E(TALK+"('bride')"); await asyncio.sleep(.3)
                if await w.E("game.busy"): break
            await w.until("!game.busy",25)
    t=await A.until("!__surprise.S.ev",20); m1=await w.E("[game.save.money,game.save.respect]"); ok(tag+k+' is over, and it was worth something' if k!='tourist' else tag+k+' is over',t is not None and (m1!=m0 or k in('tourist','drunk')),(t,m0,m1,None if t is not None else await A.E(WHY),None if t is not None else await w.E('LOG.slice(-4)')))
    await asyncio.sleep(.8); left=await A.E("game.world.ents.filter(e=>!e.hidden&&e.id.startsWith('ev_')&&!(e.look&&e.look.kind==='dog')).map(e=>e.id)"); ok(tag+k+': everybody is a passer-by again',not left,left); ok(tag+k+': nobody is stuck',not await w.E("game.busy||game.ui.active"))
    if 'log' in sys.argv: print('\n'.join('      '+l for l in await w.E("LOG")))
SHOTS_=('thief','drivers','tourist','groom')
HOUR={'thief':12,'dog':12,'tourist':12,'drunk':21,'drivers':13,'groom':13}
WHICH=[k for k in PLAN if k in sys.argv] or list(PLAN)
async def solo(b):
    w=await game(b,'solo',store={'daybreak-city':'parts'} if 'parts' in sys.argv else None); await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','metGiorgio','tip_card','driveTut','driveTut2'])game.set(k);game.save.party[0].level=14;game.loadMap('xaravgi',22,20,'down');game.fade=game.fadeTarget=0;game.calmT=game.clock+99999;0})()"); await asyncio.sleep(1); await w.E(SKIP); await w.E(BOT)
    for k in WHICH:
        if k=='drivers': await w.E("game.loadMap('avenue',30,14,'down');game.fade=game.fadeTarget=0;0"); await asyncio.sleep(2)
        if k=='groom': await w.E("game.loadMap('xaravgi',22,20,'down');game.fade=game.fadeTarget=0;0"); await asyncio.sleep(2)   # not in the traffic of the avenue: there they give up now and then
        await scene(w,w,k,'alone: ',HOUR[k])
    await w.pg.close()
async def online_(b):
    A,B=await two(b); await go_to([A,B],'xaravgi',22,20)
    for w in(A,B): await w.E("window.__noTips=1;for(const k of ['ch1Done','metGiorgio'])game.set(k);0"); await w.E(BOT)
    H=A if await A.E("game.coop.host") else B; G=B if H is A else A; await H.E("setInterval(()=>{game.calmT=game.clock+99999;if(game.brawl&&!game.brawl.outcome){game.brawl.outcome='win';game.brawl.endT=0}},400);0")   # the host only watches: a fight of his own would make the scene wait
    for k in WHICH:
        if k=='groom': await go_to([A,B],'xaravgi',22,20); await asyncio.sleep(2)
        await H.E(f"game.digging={'true' if k=='dog' else 'false'};0")   # the dog runs to the host first: he has his hands full, so the guest has to catch him
        if k=='drivers': await go_to([A,B],'avenue',30,14); await asyncio.sleep(2); await scene(H,G,k,'online, the guest: ',HOUR[k]); continue
        if await H.E('game.save.map')!='xaravgi': await go_to([A,B],'xaravgi',22,20); await asyncio.sleep(2)
        await G.E("(()=>{const p=game.player;p.x=p.fx=23;p.y=p.fy=20;p.px=23*16;p.py=320;0})()"); await H.E("(()=>{const p=game.player;p.x=p.fx=22;p.y=p.fy=20;p.px=22*16;p.py=320;0})()"); await asyncio.sleep(.6); await scene(H,G,k,'online, the guest: ',HOUR[k])
async def f(b):
    if 'online' not in sys.argv: await solo(b)
    if 'solo' not in sys.argv: await online_(b)
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
