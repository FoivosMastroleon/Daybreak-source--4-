from net_h import *
async def f(b):
    A,B=await asyncio.gather(game(b,'Ann'),game(b,'Bob')); await online(A,'Ann',2); await online(B,'Bob',1); await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await B.until("!!game.coop&&!game.coop.stopped",15); await asyncio.gather(A.E(SKIP),B.E(SKIP)); H,G=(A,B) if await A.E("game.coop.host") else (B,A)
    await H.E("game.runScript(()=>game.warp('xaravgi',22,24,'down'));0"); await G.until("game.coop.mapId()==='xaravgi'",15); await asyncio.sleep(3)
    print(await H.E("(()=>{let t=performance.now();for(let i=0;i<60;i++){game.lastTime=performance.now()-33;game.frame(performance.now())}return (performance.now()-t)/60})()"),'ms per hidden frame')
    await H.E("clearInterval(BT);game.blind=false;window.requestAnimationFrame=()=>0;Object.defineProperty(document,'hidden',{get:()=>true});window.__pause=false;window.FN=0;window.FM=0;{const f=game.frame.bind(game);game.frame=t=>{FN++;FM=Math.max(FM,t-game.lastTime);f(t)}};0"); t0=await H.E("game.clock"); await asyncio.sleep(6); print(await H.E("[game.clock,FN,FM]"),t0)
go(f)
