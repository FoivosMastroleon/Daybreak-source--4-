# 9.1: Pirate Radio. The job from the raincoat to the button, what each song does to the street, the Bureau; alone and for a guest. Names: job (early = the aerials, late = the rest), songs, online
from net_h import *
from co21 import two, go_to
from surp91 import BOT
from party91 import to, press, to_in, SELF
# plays the wave game: follows it
WAVE="(()=>{clearInterval(window.__wv);window.__wv=setInterval(()=>{const w=window.__tune;if(!w||!w.on)return;const d=w.to-w.x-w.v*.35;__input.up('left');__input.up('right');if(d>.03)__input.down('right');else if(d<-.03)__input.down('left')},30);0})()"
UP="(()=>{const p=game.player,w=game.world,x=44,y=4;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.dir='up';p.faceA=undefined;p.moving=false;p.z=p.zFrom=w.perch[y*w.w+x];return p.z})()"
async def start(b,name='solo'):
    w=await game(b,name,store={'daybreak-city':'parts'} if 'parts' in sys.argv else None); await w.until("!!game.ui.choice",20)
    await w.E("window.__noTips=1;game.ui.choice=null;game.debugStart?game.debugStart():0;0"); await w.E("(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','ch2Start','metGiorgio','tip_card','driveTut','driveTut2'])game.set(k);game.save.party[0].level=14;game.loadMap('avenue',36,10,'up');game.fade=game.fadeTarget=0;game.calmT=game.clock+99999;game.save.time=1440*3+12*60;0})()"); await asyncio.sleep(1); await w.E(SKIP); await w.E(BOT); await w.E(WAVE); return w
async def fight(w,t=12):
    await w.until("!!game.brawl",t)
    for _ in range(40):
        if await w.E("!!game.brawl"): await w.E("(()=>{const b=game.brawl;b.outcome='win';b.endT=0;0})()")
        await asyncio.sleep(.4)
        if not await w.E("game.brawl||game.busy"): break
async def job(w,tag,all_=None):
    """w does it; all_ = everybody online (each tunes his own)"""
    A=all_ or [w]; 
    for p in A: await p.E("PICK.length=0;LOG.length=0;0")
    if 'late' in sys.argv: await w.E("game.set('job_radio',1);for(const r of __radio.AER)game.set('rd_'+r.id);game.coop?.persist();0"); await asyncio.sleep(1)
    else: await aerials(w,tag,A)
    if 'early' in sys.argv: return
    await air(w,tag)
async def aerials(w,tag,A):
    await to(w,'avenue',36,9,'up'); await press(w,'Talk'); await w.until("game.flag('job_radio')&&!game.busy",40); ok(tag+'she tells you, you take it',await w.E("!!game.flag('job_radio')"),await w.E("LOG.slice(-2)"))
    for i,(m,x,y) in enumerate((('stadium',6,13),('panorama',50,11),('rustworks',4,21))):
        for p in A: await to(p,m,x+(A.index(p) if p is not w else 0),y,'up')
        await press(w,'Tune'); await w.until(f"__radio.AER.filter(r=>game.flag('rd_'+r.id)).length==={i+1}&&!game.busy",50)
    ok(tag+'three aerials',await w.E("__radio.AER.every(r=>game.flag('rd_'+r.id))"),await w.E("LOG.slice(-4)"))
async def air(w,tag):
    await to(w,'avenue',39,9,'up'); z=await w.E(UP); await asyncio.sleep(.5); await w.shot('radio_roof',3); ok(tag+'the desk is on the roof of the police',z>5 and await w.E("(game.findAct()||{}).verb")=='Radio',(z,await w.E("(game.findAct()||{}).verb"))); await w.E("PICK.push(0,2);0"); await press(w,'Radio'); await w.until("game.flag('rdVan')&&!game.busy",40)
    ok(tag+'on the air',await w.E("game.flag('rdSong')")=='losing',await w.E("LOG.slice(-3)")); await asyncio.sleep(1); ok(tag+'three in beige at the ladder',await w.E("game.world.ents.filter(e=>!e.hidden&&/^rdb/.test(e.id)).length")==3)
    await w.E("(()=>{const p=game.player;p.z=p.zFrom=0;0})()"); await to_in(w,41,9,'up'); await asyncio.sleep(.5); await press(w,'Talk'); await fight(w,40); await w.until("!!game.flag('rdDone')&&!game.busy",40)
    ok(tag+'the job is done, and they are gone',await w.E("game.flag('job_radio')==='done'") and not await w.E("game.world.ents.some(e=>!e.hidden&&/^rdb/.test(e.id))"),await w.E("LOG.slice(-4)"))
async def songs(w,tag,see=None):
    """w is the street; see = a friend who should feel it too"""
    see=see or w
    for p in {w,see}: await to(p,'avenue',30+(3 if p is not w else 0),8)
    await w.E("__radio.put(game,'gaia',0);0"); await see.until("game.flag('rdSong')==='gaia'",5); await see.E("game.save.party[0].hp=40;0"); await asyncio.sleep(4); ok(tag+'calm: you heal, and nobody starts a fight',await see.E("game.save.party[0].hp>40&&game.calmT>game.clock"),await see.E("[game.save.party[0].hp,game.calmT-game.clock]")); c=await see.E("__score.cue&&__score.cue.id"); ok(tag+'you hear it in the street',c=='gaia',c)
    await see.shot('radio_air',3)
    await w.E("__radio.put(game,'losing',0);0"); t=await see.until("game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.ped!==undefined&&e.emote).length>=2",25); ok(tag+'dance: they put their bags down',t is not None,t); await see.shot('radio_dance',3)
    await w.E("__radio.put(game,'electro',0);0"); t=await w.until("!!__radio.S.fight&&!__radio.S.fight.go",40); ok(tag+'fight: two of them remember something',t is not None,t)
    if t is not None and see is not w: t=await see.until("game.world.ents.filter(e=>!e.hidden&&e.def&&e.hurtT>0).length>0",8); ok(tag+'the friend sees them',t is not None,t)
    await w.E("__radio.put(game,'green',0);0"); await see.until("__radio.air(game)==='drive'",5); ok(tag+'drive',await see.E("__radio.air(game)")=='drive')
    # the bar: up while it plays, down when it doesn't; full: they come; nobody there: quiet until tomorrow
    await w.E("__radio.put(game,'green',.5);game.save.time+=50;0"); await asyncio.sleep(.5); a=await see.E("__radio.heat(game)"); await w.E("__radio.put(game,'');game.save.time+=80;0"); await asyncio.sleep(.5); b_=await see.E("__radio.heat(game)"); ok(tag+'the bar goes up and down',.66<a<.8 and .4<b_<.6,(a,b_))
    await w.E("game.save.time=Math.floor(game.save.time/1440)*1440+1440+600;__radio.put(game,'green',.99);game.save.time+=10;0"); t=await w.until("!!game.flag('rdFound')",6); await asyncio.sleep(1); ok(tag+'found: they stand at the ladder',t is not None and await see.E("game.world.ents.filter(e=>!e.hidden&&/^rdb/.test(e.id)).length")==3)
    await to(see,'avenue',41,9,'up'); await press(see,'Talk'); await fight(see,20); await asyncio.sleep(1); ok(tag+'sent home: still on the air, from zero',await w.E("!game.flag('rdFound')&&game.flag('rdSong')==='green'&&__radio.heat(game)<.1"),await w.E("[game.flag('rdFound'),game.flag('rdSong'),__radio.heat(game)]"))
    await w.E("__radio.put(game,'green',.99);game.save.time+=10;0"); await w.until("!!game.flag('rdFound')",6); await w.E("game.save.time+=120;0"); t=await see.until("game.flag('rdOff')===game.day&&!game.flag('rdSong')",6); ok(tag+'nobody came: quiet until tomorrow',t is not None); await asyncio.sleep(.5); ok(tag+'and they are gone',not await see.E("game.world.ents.some(e=>!e.hidden&&/^rdb/.test(e.id))"))
async def f(b):
    if 'online' not in sys.argv:
        w=await start(b)
        if 'songs' not in sys.argv: await job(w,'alone: ')
        else: await w.E("for(const k of ['rdAir','rdDone'])game.set(k);game.set('job_radio','done');for(const r of __radio.AER)game.set('rd_'+r.id);0")
        if 'job' not in sys.argv: await songs(w,'alone: ')
        await w.pg.close()
    if 'solo' not in sys.argv and ('online' in sys.argv or not {'job','songs'}&set(sys.argv)):
        A,B=await two(b); await go_to([A,B],'avenue',34,10)
        for w in(A,B): await w.E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','metGiorgio'])game.set(k);0"); await w.E(BOT); await w.E(WAVE)
        H=A if await A.E("game.coop.host") else B; G=B if H is A else A; await H.E("game.save.time=1440*3+720;0"); await asyncio.sleep(1)
        if 'songs' not in sys.argv: await job(G,'the guest: ',[G,H])
        else: await H.E("for(const k of ['rdAir','rdDone'])game.set(k);game.set('job_radio','done');for(const r of __radio.AER)game.set('rd_'+r.id);game.coop.persist();0"); await asyncio.sleep(1)
        if 'job' not in sys.argv: await songs(H,'the guest: ',G)
    print('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': go(f)
