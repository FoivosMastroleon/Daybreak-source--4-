from net_h import *
P="[game.save.map,game.coop.mapId(),game.player.x,game.player.y,!!game.cine,game.busy,game.fade].join()"
PUT="(x,y,d)=>{const p=game.player;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.moving=false;p.dir=d;p.z=p.zFrom=0;p.faceA=undefined;p.faceDir=undefined}"
TO="(()=>game.ui.toasts.map(t=>t.text).join(' | '))()"
BR="(()=>{const b=game.brawl;return b?JSON.stringify(b.bodies.filter(q=>!q.gone).map(q=>[q.ctl,q.side,q.name,Math.round(q.x),Math.round(q.y),q.f.hp,q.state])):game.scene})()"
# a simple fighter: walks to the nearest foe and hits
FIGHT="(()=>{clearInterval(window.FT);window.FT=setInterval(()=>{const b=game.brawl,K=['up','down','left','right'];for(const k of K)__input.up(k);__input.up('a');if(!b)return;const me=b.bodies.find(q=>q.ctl==='p1');me.f.hp=Math.max(me.f.hp,90);const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0];if(!f)return;const dx=f.x-me.x,dy=f.y-me.y,d=Math.hypot(dx,dy);if(d<13){if(Math.abs(dx)>Math.abs(dy))__input.down(dx>0?'right':'left');else __input.down(dy>0?'down':'up');__input.down('a')}else{const q=b.steer(me,f.x,f.y);if(Math.abs(q.x)>.35)__input.down(q.x>0?'right':'left');if(Math.abs(q.y)>.35)__input.down(q.y>0?'down':'up')}},70)})()"
async def meet2(b,skipfilm=True):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15)
    H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    await G.E("game.set('tip_card');0")
    if skipfilm: await asyncio.gather(A.E(SKIP),B.E(SKIP))
    return H,G
async def f(b):
    H,G=await meet2(b,False); await G.until("!!game.cine",10); await asyncio.sleep(1); await G.E("game.cine.skip=true;0"); t=await G.until("!game.cine&&game.fade===0&&game.coop.mapId()==='home'",10); ok('whoever skips the film waits at home',t is not None and await H.E("!!game.cine"),await G.E(P)); await G.shot('p5_home1',3)
    await H.E("game.cine.skip=true;0"); t=await H.until("!game.cine&&game.fade===0&&game.coop.mapId()==='home'",15); await H.E(SKIP); await asyncio.sleep(1.5); q=[await w.E("[game.coop.mapId(),game.player.x,game.player.y,[...game.coop.others.values()][0].here].join()") for w in(H,G)]; ok('both start in the same flat, side by side',q[0]=='home,1,3,true' and q[1].startswith('home,') and q[1].endswith('true') and q[0]!=q[1],q); await H.shot('p5_home2',6)
    await warp_all('xaravgi',22,24,'down'); await G.until("game.coop.mapId()==='xaravgi'&&!game.busy&&game.fade===0",15); await asyncio.sleep(2)
    for w in(H,G): await w.E("game.save.party[0].level=8;game.save.party[0].xp=512;game.save.party[0].hp=100;0")
    # --- the friend punches people in the street
    await H.E("Math._r=Math.random;0"); seen=set()
    for mood,rnd in (('run',.99),('fight',.02)):
        await H.E(f"Math.random=()=>{rnd};0")
        for tr in range(6):
            pid=await G.E("(()=>{const p=game.player;const e=game.world.ents.filter(e=>!e.hidden&&e.def&&e.def.ped!==undefined&&!(e.sitK>0)&&!(e.downT>0)&&!/kid|teen/.test(e.def.look)&&!window.USED?.has(e.id)).sort((a,b)=>Math.hypot(a.px-p.px,a.py-p.py)-Math.hypot(b.px-p.px,b.py-p.py))[0];if(!e){window.USED=new Set();return ""}(window.USED=window.USED||new Set()).add(e.id);return e.id})()")
            if not pid: await asyncio.sleep(2.5); continue
            await H.E(f"(()=>{{const e=game.world.ents.find(q=>q.id==='{pid}');e.walk=null;e.wanderT=99;e.moving=false;e.px=e.x*16;e.py=e.y*16;clearInterval(window.KEEP);window.KEEP=setInterval(()=>{{if(!(e.panic>0)&&!e.busy){{e.wanderT=9;e.walk=null;e.goal=null}}}},30)}})()"); await asyncio.sleep(.6)
            r=await G.E(f"(()=>{{const e=game.world.ents.find(q=>q.id==='{pid}');for(const [d,a,b] of [['up',0,1],['down',0,-1],['left',1,0],['right',-1,0]])if(!game.world.blocked(e.x+a,e.y+b,game.player)){{({PUT})(e.x+a,e.y+b,d);return [e.def.name,e.x,e.y,d].join()}}return 'no room'}})()")
            await asyncio.sleep(.15); await G.E("__input.down('x')"); await asyncio.sleep(.1); await G.E("__input.up('x')"); await asyncio.sleep(.7); h=await H.E(f"(()=>{{const e=game.world.ents.find(q=>q.id==='{pid}');return [e.hits,e.mood,(e.panic||0).toFixed(1),game.save.wanted.toFixed(1),e.busy].join()}})()"); print(mood,r,'host says',h,'| guest',await G.E("game.scene+' '+game.busy"),await G.E(TO))
            if mood in h or 'cops' in h or await G.E("game.scene==='brawl'||game.busy"): break
        ok(f'a friend hits somebody: {mood}',mood in h or 'cops' in h)
        await H.E("clearInterval(KEEP);Math.random=Math._r;0")
        if mood=='run': await asyncio.sleep(5)
    m0=[await w.E("game.save.party[0].xp") for w in(H,G)]
    for w in (H,G): await w.E("setInterval(()=>{const m=game.brawl&&game.brawl.bodies.find(q=>q.ctl==='p1');if(m)m.f.hp=Math.max(m.f.hp,95)},100);0")
    t=await G.until("!!game.brawl",5); ok('the fight starts at his PC',t is not None,await G.E(BR))
    # the host walks up and is in it
    await H.E(f"({PUT})(...(()=>{{const o=[...game.coop.others.values()][0].b;return [o.x+2,o.y,'left']}})());0"); t=await H.until("!!game.brawl",6); ok('the other walks into the fight',t is not None,[await H.E(BR),await G.E(BR)])
    for i in range(0): print(i,await H.E(BR),await G.E(BR),'|',await H.E(TO),'|',await G.E(TO),await G.E('game.busy')); await asyncio.sleep(.25)
    for w,n in((G,'G'),(H,'H')): print('ok? ',n,await w.E("[game.scene,!!game.brawl,game.brawl&&game.brawl.result,game.busy,game.save.party[0].hp].join()"),str(await w.E(BR))[:200])
    q=[json.loads(await w.E(BR)) for w in(G,H)]; foe=[[x for x in l if x[1]=='foe'] for l in q]; ok('both see the same enemies',len(foe[0])==len(foe[1]) and all(abs(a[3]-b[3])+abs(a[4]-b[4])<34 for a,b in zip(foe[0],foe[1])),foe)
    hp0=sum(x[5] for x in foe[0]); await H.E(FIGHT); await asyncio.sleep(6); q=json.loads(await G.E(BR)) if await G.E("!!game.brawl") else None; ok('the helper really hurts them',q is None or sum(x[5] for x in q if x[1]=='foe')<hp0,[hp0,q])
    await G.E(FIGHT); t=await G.until("!game.brawl",60); t2=await H.until("game.scene==='world'",8); await asyncio.sleep(1.2); m1=[await w.E("game.save.party[0].xp") for w in(H,G)]; ok('it ends for both, both get the XP',t is not None and t2 is not None and all(b>a for a,b in zip(m0,m1)),[t,m0,m1,await H.E(TO)])
if __name__=='__main__': go(f)
