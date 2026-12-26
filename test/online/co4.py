from net_h import *
import random
MONK="""(secs)=>new Promise(res=>{const K=['up','down','left','right'],t0=performance.now();let held=null,ev=0,far=0;const log={maps:{},talk:0,menu:0,toast:new Set(),fight:0,drive:0};const it=setInterval(()=>{const g=game,now=performance.now();
 if(now-t0>secs*1000){clearInterval(it);for(const k of K.concat(['a','b','start','x','y']))__input.up(k);if(g.pause)g.pause.close();res({maps:log.maps,talk:log.talk,menu:log.menu,fight:log.fight,drive:log.drive,toast:[...log.toast].slice(0,12)});return}
 const m=g.coop.mapId();log.maps[m]=(log.maps[m]||0)+1;if(g.ui.say||g.ui.choice)log.talk++;if(g.pause)log.menu++;if(g.scene==='brawl')log.fight++;if(g.drive)log.drive++;for(const t of g.ui.toasts)log.toast.add(t.text||String(t.msg||t.t));
 for(const k of ['a','b','start','x'])__input.up(k);
 if(now<ev)return;for(const k of K)__input.up(k);const r=Math.random();
 if(g.ui.say||g.ui.choice||g.pause){if(g.ui.choice&&Math.random()<.5)__input.down('down');__input.down(Math.random()<.6?'a':'b');ev=now+120;setTimeout(()=>{for(const k of ['a','b','down'])__input.up(k)},60);return}
 if(g.busy||g.cine){ev=now+100;if(g.cine)g.cine.skip=true;return}
 if(r<.12&&g.scene==='world'){const w=g.world.def.warps.filter(q=>!q.cond||true);const q=w[Math.random()*w.length|0];if(q){const p=g.player;let D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[q.dir];const X=q.x-D[0],Y=q.y-D[1];if(!g.world.blocked(X,Y,p)){p.x=p.fx=X;p.y=p.fy=Y;p.px=X*16;p.py=Y*16;p.moving=false;p.dir=q.dir;g.save.dir=q.dir;__input.down(q.dir);ev=now+900;return}}}
 if(r<.3){__input.down('a');ev=now+150;return} if(r<.34){__input.down('start');ev=now+200;return} if(r<.38){__input.down('x');ev=now+200;return}
 __input.down(K[Math.random()*4|0]);if(Math.random()<.4)__input.down('b');ev=now+300+Math.random()*900},33)})"""
async def f(b):
    W0=[]; await guard(W0,g(b,W0),float(sys.argv[2]))
async def g(b,W0):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); W0+=[A,B]; await watch(A); await watch(B); print('open',flush=True); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15); await asyncio.gather(A.E(SKIP),B.E(SKIP)); H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    print('in the game',flush=True)
    await warp_all('xaravgi',22,24,'down'); await G.until("game.coop.mapId()==='xaravgi'",15)
    for i in range(int(sys.argv[1])):
        r=await asyncio.gather(H.pg.evaluate(MONK,25),G.pg.evaluate(MONK,25)); print('host',r[0]); print('guest',r[1]); await asyncio.sleep(5)
        await asyncio.gather(H.E(SKIP),G.E(SKIP)); await asyncio.sleep(1); q=[json.loads(await w.E("JSON.stringify({m:game.coop.mapId(),stop:game.coop.stopped,busy:game.busy,scene:game.scene,ui:!!(game.ui.say||game.ui.choice),n:game.world.ents.filter(e=>!e.hidden).map(e=>e.id).sort(),h:game.save.money,rev:game.coop.s.done.rev,L:!!game.coop.leaving,say:game.ui.say&&game.ui.say.text})")) for w in(H,G)]
        a,c=q; same=set(a['n'])^set(c['n']); ok(f'round {i+1}: both play on (the same people where they are together)',(not a['stop'] and not c['stop'] and not c['busy'] and (a['m']!=c['m'] or len(same)<3)) or a['scene']=='brawl',{k:(a[k],c[k]) for k in('m','stop','busy','scene','ui','rev','L','say')}|{'diff':list(same)[:6]})
    # a hidden window
    if await H.E("game.scene==='world'"):
        await H.E("clearInterval(BT);game.blind=false;window.requestAnimationFrame=()=>0;Object.defineProperty(document,'hidden',{get:()=>true});window.__pause=false;0"); t0=await H.E("game.clock"); await asyncio.sleep(12); t1=await H.E("game.clock"); ok('a hidden host window keeps the game going',t1-t0>8 and not await G.E("game.coop.stopped"),f'{t1-t0:.1f} s of 12')
go(f)
