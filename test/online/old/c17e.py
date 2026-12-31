# load a saved turn and look: python3 c17e.py FILE JSFILE SHOT
import sys; ARG=sys.argv[1:]; sys.argv=['x','1',ARG[0]]
import co17
from co17 import *
async def load(b,path):
    old=pickle.load(open(path,'rb')); A,B=await asyncio.gather(*[game(b,n,store=old[n]) for n in('Ann','Bob')])
    await asyncio.gather(openl(A),openl(B)); await click(A,'Continue'); await asyncio.sleep(.5); await A.until("document.querySelectorAll('#coop textarea[readonly]').length>0",15); inv=await A.pg.locator('#coop textarea[readonly]').first.input_value(); await click(B,'Continue'); await B.until("document.querySelector('#coop textarea[placeholder=\"Paste the invite\"]')",15); await B.pg.locator('#coop textarea[placeholder="Paste the invite"]').fill(inv); await B.until("document.querySelectorAll('#coop textarea[readonly]').length===2",15); ans=await B.pg.locator('#coop textarea[readonly]').nth(1).input_value(); await A.pg.locator('#coop textarea[placeholder="Paste the answer"]').fill(ans); await A.until("!!game.coop&&!game.coop.stopped",30)
    for w in(A,B): await w.E("clearInterval(window.BT);window.BT=setInterval(()=>game.frame(performance.now()),33);0")
    await asyncio.gather(A.E(SKIP),B.E(SKIP)); [await w.E(PRE+BOT) for w in(A,B)]; return A,B
