from net_h import *
async def f(b):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15)
    P="[game.save.map,game.coop.mapId(),game.player.x,game.player.y,!!game.cine,game.busy].join()"
    # one skips the film, the other watches a while
    H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    if len(sys.argv)>1:
        for i in range(8): print(i,await H.E(P),'|',await G.E(P)); await asyncio.sleep(1); (await G.E("game.cine&&(game.cine.skip=true);0") if i==2 else 0)
        for i in range(30):
            await H.E("if(game.cine)game.cine.skip=true;0"); await asyncio.sleep(.5)
            if i%6==0: print('h skip',await H.E(P),'|',await G.E(P))
    await asyncio.gather(A.E(SKIP),B.E(SKIP)); print('start',await H.E(P),'|',await G.E(P)); await H.shot('n_startH',4); await G.shot('n_startG',4)
    # into the weeds
    await H.E("game.runScript(()=>game.warp('panorama',22,24,'down'));0"); await G.until("game.coop.mapId()==='panorama'&&!game.busy",15); await asyncio.sleep(2)
    print(await G.E("""(()=>{const w=game.world;for(let y=2;y<w.h-2;y++)for(let x=2;x<w.w-2;x++)if(w.tile(x,y)==='"'&&w.tile(x+1,y)==='"'&&!w.solid[y*w.w+x]){const p=game.player;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.moving=false;return [x,y,w.def.encounters&&w.def.encounters.rate].join()}return 'no weeds'})()"""))
    await G.E("window.WK=setInterval(()=>{const k=Math.random()<.5?'left':'right';if(game.scene==='world'){__input.down(k);setTimeout(()=>__input.up(k),500)}},700);0")
    t=await G.until("game.scene==='brawl'",60); print('fight',t); c0=await G.E("game.clock"); await asyncio.sleep(4); print('clock',c0,await G.E("game.clock"),await G.E("JSON.stringify(game.brawl&&game.brawl.bodies.map(b=>[b.ctl,Math.round(b.x),b.f.hp,b.state]))")); await G.shot('n_weeds',4)
go(f)
