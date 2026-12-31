# online for a while: does memory keep growing, does anything stall
import sys
from co10 import PUT
from co21 import two
from co13 import go_to
from net_h import *
MEM="(()=>{const m=performance.memory;return [Math.round(m.usedJSHeapSize/1e6),game.world.ents.length,game.world.vehicles.length,(game.world.cars||[]).length,Object.keys(game.worlds).length,game.coop?[...game.coop.others.values()].map(o=>o.tr.a.length).join('/'):0]})()"
async def f(b):
    A,B=await two(b); print('two ok',flush=True); await go_to([A,B],'avenue',20,14); print('avenue ok',flush=True)
    for w in (A,B): await w.E("window.STALL=0;window.LT=performance.now();window.ST=setInterval(()=>{const t=performance.now();if(t-LT>1500)STALL++;LT=t},100);0")
    run="window.RR=setInterval(()=>{const k=['left','right','up','down'][(performance.now()/1700|0)%4];for(const q of ['left','right','up','down'])__input.up(q);__input.down(k);__input.down('run')},80);0"
    for w in (A,B): await w.E(run)
    secs=int(sys.argv[1]) if len(sys.argv)>1 else 240
    for i in range(secs//30):
        await asyncio.sleep(30)
        a=await A.E(MEM); bb=await B.E(MEM); print(f'{(i+1)*30:4}s host',a,'guest',bb,'stalls',await A.E("STALL"),await B.E("STALL"),flush=True)
        if i%3==2:
            for w,o in ((A,B),(B,A)):
                m=await w.E("game.coop.mapId()"); nm='xaravgi' if m!='xaravgi' else 'avenue'
            await A.E(f"game.runScript(()=>game.warp('{nm}',22,14,'down'),'story');0"); await asyncio.sleep(6)
    ok('still playing',await A.E("!game.coop.stopped") and await B.E("!game.coop.stopped"))
go(f)
