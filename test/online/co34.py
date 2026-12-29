# online: everybody hears the music of the place he's in; whoever comes to the same place hears the same bar at the same moment
from co21 import two
from net_h import *
import net_h
from co30 import key, clear
_ok=net_h.ok
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
NOW="(()=>{const v=__score.cur;return [v?v.id:'',v?(v.whole?'whole':'loop'):'',v?+v.pos()[0].toFixed(3):0,Date.now()/1000,music.ctx&&music.ctx.state,v?+v.out.gain.value.toFixed(2):0,v?Math.round(v.lp.frequency.value):0]})()"
async def both(A,B): return await asyncio.gather(A.E(NOW),B.E(NOW))
def apart(a,b,loop=0):
    d=(a[2]-a[3])-(b[2]-b[3]); return round(d,3) if not loop else round(min((d+k*loop for k in(-1,0,1)),key=abs),3)
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');game.set('ch2Start');game.set('seenAvenue');0")
    await warp_all('xaravgi',20,20); await asyncio.sleep(3); await clear([A,B]); a,c=await both(A,B); ok('on the street nobody hears a game song',a[0]==c[0]=='',a,c)
    for m,i,L in (('moon','green',164.5716),('dream','gaia',187.5)):
        for w,o,n in ((A,B,'host first'),(B,A,'guest first')):
            await warp_all('xaravgi',20,20); await asyncio.sleep(2); await clear([A,B])
            await w.E(f"game.runScript(()=>game.warp('{m}',8,14,'down'));0"); await w.until(f"__score.cur&&__score.cur.id==='{i}'",20); await asyncio.sleep(5); a=await w.E(NOW); c=await o.E(NOW); ok(f'{m}, {n}: he hears it'+(' (a friend may come along)' if w is A else ', the other one does not'),a[0]==i and (w is A or c[0]==''),a,c)
            await o.E(f"game.runScript(()=>game.warp('{m}',10,14,'down'));0"); t=await o.until(f"__score.cur&&__score.cur.id==='{i}'",25); await asyncio.sleep(4); a,c=await both(A,B); ok(f'{m}, {n}: together, the same moment of the song',t is not None and a[0]==c[0]==i and abs(apart(a,c,L))<.15,f'{apart(a,c,L)} s apart',a,c); await clear([A,B])
    # a street fight: who's in it hears it
    for w in (A,B): await w.E("game.busy=false;0")
    await warp_all('xaravgi',18,22); await asyncio.sleep(3); await clear([A,B])
    await A.E("(()=>{const s=game.save.party[0];s.hp=170;void game.runScript(async()=>{window.__res=await game.startBattle([['goon',12],['goon',12]],undefined,0,undefined,{street:true})})})()"); t=await A.until("__score.cur&&__score.cur.id==='electro'",12); await asyncio.sleep(1.5); a,c=await both(A,B); print('    ',await B.E("JSON.stringify([game.scene,!!game.brawl,game.brawl&&game.brawl.free_])"),flush=True); ok('street fight: both hear Electro Ball',a[0]==c[0]=='electro',f'{apart(a,c,30)} s apart',a,c)
    await A.E("for(const b of game.brawl.bodies)if(b.side==='foe'){b.f.hp=0;b.hp=0;b.state='down';b.gone=true};0"); await A.until("!game.brawl",15); await asyncio.sleep(4); a,c=await both(A,B); ok('after the fight: quiet again for both',a[0]==c[0]=='',a,c); await clear([A,B])
    # the Mad Hippy's stone sings for everybody around, whoever talks to him
    await warp_all('mountain',40,44); await asyncio.sleep(4); await clear([A,B]); a,c=await both(A,B); ok('mountain, before he talks: nothing',a[0]==c[0]=='',a,c)
    await B.E("game.runScript(()=>__scripts.madhippy(game));0") if await B.E("!!window.__scripts") else await B.E("(()=>{const e=game.world.ents.find(e=>e.id==='madhippy'),p=game.player;p.x=p.fx=e.x;p.y=p.fy=e.y+1;p.px=e.px;p.py=e.py+16;p.dir='up';p.faceA=-Math.PI/2;const a=game.findAct();window.__v=a&&a.verb;a&&a.run()})()")
    await asyncio.sleep(3); a,c=await both(A,B); ok('the guest talks to him: he hears the stone',c[0]=='losing' and c[1]=='whole',c); ok('and so does his friend',a[0]=='losing' and a[1]=='whole' and abs(apart(a,c))<.3,f'{apart(a,c)} s apart',a)
    for i in range(60):
        if not await B.E("game.busy||game.ui.active"): break
        await B.E("game.ui.choice&&(game.ui.choice.idx=0);__input.down('a');0"); await asyncio.sleep(.08); await B.E("__input.up('a');0"); await asyncio.sleep(.2)
    await clear([A,B]); await asyncio.sleep(2); a,c=await both(A,B); ok('afterwards it goes on for both',a[0]==c[0]=='losing' and a[1]==c[1]=='whole' and c[6]>15000,f'{apart(a,c)} s apart',a,c,await A.E("!!game.flag('job_trance')"),await B.E("!!game.flag('job_trance')"))
    # the cave: the dance needs the same beat for both
    for w in (A,B): await w.E("game.set('trPass');0")
    await A.E("game.runScript(()=>game.warp('cave',13,17,'up'));0"); await asyncio.sleep(5); await B.E("game.runScript(()=>game.warp('cave',14,17,'up'));0"); await B.until("game.save.map==='cave'",20); await asyncio.sleep(5); await clear([A,B]); a,c=await both(A,B); ok('in the cave: the loop, the same bar',a[0]==c[0]=='losing' and a[1]==c[1]=='loop' and abs(apart(a,c,178.2834))<.15,f'{apart(a,c,178.2834)} s apart',a,c)
    # one of them chose his own list
    await warp_all('moon',8,14); await asyncio.sleep(3); await B.E("__songs.choose('mine');0"); await asyncio.sleep(2); a,c=await both(A,B); ok('one plays only his own list: the other keeps the moon song',a[0]=='green' and c[0]=='',a,c)
    for w,n in ((A,'Ann'),(B,'Bob')): ok(n+': still in the game',await w.E("!!game.coop&&!game.coop.left"))
if __name__=='__main__': go(f)
