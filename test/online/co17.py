# two players play the whole story online, taking turns; the clocks run faster (TURBO). python3 co17.py SECS [resume]
from paths import *
from net_h import *
import re, pickle
BOT=open(HERE+'botnet.js').read(); PRE="window.LOG=[];(()=>{const o=game.runScript.bind(game);let n=0;window.RUN=new Map();game.runScript=(f,t,e)=>{const i=++n,b=game.busy;RUN.set(i,[t,e&&e.id,b,String(f).slice(0,140)]);const p=o(f,t,e);Promise.resolve(p).then(()=>RUN.delete(i));return p};for(const k of ['fadeTo','wait','walk','warp','loadMap','say','filmFor']){const q=game[k].bind(game);game[k]=(...a)=>{LOG.push(k+':'+a.map(x=>typeof x==='object'?(x&&x.id||'{}'):String(x)).join(',').slice(0,60)+'@'+game.clock.toFixed(1));if(LOG.length>40)LOG.shift();return q(...a)}}})();window.tap=(k,t)=>{__input.down(k);setTimeout(()=>__input.up(k),Math.max(40,t*1000))};window.step=()=>{};"
SAVE=TMP+'co17.pkl' if os.environ.get('N')!='3' else TMP+'co17_3.pkl'
ST="JSON.stringify([game.coop.mapId(),game.player.x,game.player.y,game.scene,game.busy,!!game.cine,game.ui.say&&game.ui.say.text,!!game.ui.choice,game.coop.host,game.coop.stopped,!!game.coop.lock,game.coop.talking,game.save.party.map(f=>f.name+f.level).join('+'),game.save.money,Math.floor(game.save.time),game.flag('obj')])"
DEEP="JSON.stringify([[...RUN.values()],LOG.slice(-12),game.clock.toFixed(1),game.waiters.length,game.fade,game.fadeTarget,!!game.fadeRes,!!game.coop.go,!!game.coop.leaving,game.coop.waits.length,game.coop.film,game.coop.quiet,game.coop.entered,!!game.coop.late,game.brawl&&[game.brawl.free_,game.brawl.queue.length,game.brawl.endT,game.brawl.outcome,[game.brawl.bx0,game.brawl.by0,game.brawl.bx1,game.brawl.by1],game.brawl.bodies.map(b=>[b.id,b.ctl,b.side,b.name,b.x|0,b.y|0,b.f.hp+'/'+b.max,b.state,!!b.gone,+b.t.toFixed(1),b.lost])],game.ui.say&&[game.ui.say.shown,game.ui.say.text.length]])"
FL="JSON.stringify(Object.keys(game.coop.s.camp.shared.flags).filter(k=>game.coop.s.camp.shared.flags[k]).sort())"
async def dump(w): return json.loads(await w.E("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))"))
async def openl(w):
    await w.until("!!game.ui.choice",40); await w.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')"); await w.until("!document.getElementById('coop').hidden",10)
async def f(b):
    lim=float(sys.argv[1]); T0=time.time(); res=len(sys.argv)>2; old=pickle.load(open(SAVE if sys.argv[2]=='resume' else sys.argv[2],'rb')) if res else None
    N3=os.environ.get('N')=='3'
    A,B=await asyncio.gather(*[game(b,n,store=old and old[n]) for n in('Ann','Bob')]); C=await game(b,'Cid') if N3 else None
    if N3:
        for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cid',5)): await online(w,n,i)
        await click(A,'Start a new campaign'); await click(B,'Join a friend'); await click(C,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await asyncio.sleep(.5); await meet(A,C); await A.until("__lobby.guys.size===2",20); await click(A,'Start with these 3'); await C.until("!!game.coop&&!game.coop.stopped",30)
    elif not res:
        await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2')
    else:
        await asyncio.gather(openl(A),openl(B)); await click(A,'Continue'); await asyncio.sleep(.5); await A.until("document.querySelectorAll('#coop textarea[readonly]').length>0",15); inv=await A.pg.locator('#coop textarea[readonly]').first.input_value(); await click(B,'Continue'); await B.until("document.querySelector('#coop textarea[placeholder=\"Paste the invite\"]')",15); await B.pg.locator('#coop textarea[placeholder="Paste the invite"]').fill(inv); await B.until("document.querySelectorAll('#coop textarea[readonly]').length===2",15); ans=await B.pg.locator('#coop textarea[readonly]').nth(1).input_value(); await A.pg.locator('#coop textarea[placeholder="Paste the answer"]').fill(ans)
    await A.until("!!game.coop&&!game.coop.stopped",30); await B.until("!!game.coop&&!game.coop.stopped",30)
    for w in[A,B]+([C] if C else []): await w.E("clearInterval(window.BT);window.BT=setInterval(()=>game.frame(performance.now()),33);0")
    L=[A,B]+([C] if C else []); await asyncio.gather(*[w.E(SKIP) for w in L]); [await w.E(PRE+BOT) for w in L]
    turn=old['turn'] if res else 0; idle=0; hist=old['hist'] if res else []; last=T0
    while time.time()-T0<lim:
        w=L[turn%len(L)]; o=L[(turn+1)%len(L)]; X=[x for x in L if x is not w]; f0=set(json.loads(await w.E(FL))); o0=await w.E("String(game.flag('obj'))"); t1=time.time(); [await x.E('window.helpStop=false;void hbot();0') for x in X]; await w.E("window.botStop=false;window.log=[];window.BR=null;sbot(900).then(r=>BR=r);0"); why='time'
        while time.time()-t1<900/TURBO+25:
            await asyncio.sleep(.4); fl=set(json.loads(await w.E(FL))); obj=await w.E("String(game.flag('obj'))")
            if obj!=o0 and time.time()-t1>3: why='obj'; break
            if await w.E("BR"): why='BR '+str(await w.E("BR")); break
            if bad: break
        await w.E("window.botStop=true;0"); [await x.E('window.helpStop=true;0') for x in X]; calm=await w.until("(game.busy&&(game.ui.say||game.ui.choice)&&(tap('a',.04),0),!game.busy&&!game.ui.active&&game.scene==='world'&&!game.cine)",45); [await x.E("['up','down','left','right','run','a'].forEach(k=>__input.up(k));0") for x in L]
        fl=set(json.loads(await w.E(FL))); same=None
        for x in L: await x.until("(game.busy&&(game.ui.say||game.ui.choice)&&(tap('a',.04),0),game.cine&&(game.cine.skip=true),!game.busy&&!game.ui.active&&game.scene==='world'&&!game.cine&&!game.coop.lock)",30)
        for _ in range(20):
            fo=set(json.loads(await o.E(FL)));fl=set(json.loads(await w.E(FL)))
            if fo==fl: same=True; break
            await asyncio.sleep(.4)
        s=[await x.E(ST) for x in(w,o)]; new=sorted(fl-f0); print(f"{time.time()-T0:5.0f}s {w.n}{' host' if await w.E('game.coop.host') else ''} {why} +{' '.join(new)[:160]} | {await w.E('log.filter(x=>x[0]===`[`).join(` `)')} | {o0[:60]} -> {(await w.E('String(game.flag(`obj`))'))[:70]}",flush=True)
        if not same: print('FAIL flags differ',sorted(fl^fo)[:12]); bad.append('flags differ')
        if calm is None or 'BUSY' in why: print('NOT CALM',s,flush=True); [print('  DEEP',x.n,await x.E(DEEP),flush=True) for x in L]
        if why!='obj': idle+=1; print('  no progress:',s,await w.E("JSON.stringify([log.slice(-3),game.__lastTarget,game.guideTile(),game.coop.deniedAt,game.ui.toasts.map(t=>t.text)])"),flush=True)
        else: idle=0
        hist.append((w.n,why,o0)); turn+=1; pickle.dump({'Ann':await dump(A),'Bob':await dump(B),'turn':turn,'hist':hist},open(SAVE,'wb')); pickle.dump({'Ann':await dump(A),'Bob':await dump(B),'turn':turn,'hist':hist},open(f'{TMP}c17{"_3" if N3 else ""}_{len(hist):03d}.pkl','wb'))
        if idle>=(1 if calm is None else 2 if 'BUSY' in why else 3): print('STUCK'); await w.shot('c17_stuck',3); break
        if bad and idle: break
        if await w.E("!!(game.flag('gameDone')||game.flag('ending')||/THE END/.test(String(game.flag('obj'))))"): print('THE END',time.time()-T0); break
if __name__=='__main__': go(f)
