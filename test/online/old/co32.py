# online with three: one boss, everybody's hits count the same, the enemy grows with each of us and shrinks when somebody leaves
from net_h import *
import net_h
from co21 import SKIP
from co30 import key, clear
_ok=net_h.ok
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
MX="game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()"; HP="game.brawl.bodies.filter(q=>q.side==='foe').map(q=>Math.round(q.f.hp)).join()"
async def f(b):
    W=await asyncio.gather(*[game(b,n) for n in('Ann','Bob','Cat')]); A,B,C=W
    for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cat',3)): await online(w,n,i)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await click(C,'Join a friend'); await meet(A,C); await A.until("__lobby.guys.size===2",15); await click(A,'Start with these 3')
    await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",30) for w in W]); await asyncio.gather(*[w.E(SKIP) for w in W])
    for w in W: await w.E("game.set('driveTut');game.set('driveTut2');game.set('ch1Done');game.set('ch2Start');window.__noTips=1;game.calmT=game.clock+9999;game.save.party[0].level=20;game.save.party[0].hp=230;game.save.respect=400;0")
    await C.E("(()=>{const f=JSON.parse(JSON.stringify(game.save.party[0]));f.arch='goon';f.name='GUS';f.gear={};delete f.look;game.save.party.length=1;game.addToCrew(f,true)})();0")
    await warp_all('xaravgi',17,22); await asyncio.sleep(4); await clear(W); await asyncio.sleep(1)
    await A.E("void game.runScript(async()=>{await game.startBattle([['gioni',22]],'TEST',50,[]);},'story');window.M1=0;window.IV=setInterval(()=>{const b=game.brawl;if(b){if(!M1)M1=b.bodies.find(q=>q.side==='foe').max;b.bodies.forEach(q=>{if(q.side!=='foe')q.inv=9;else if(!window.FREE){q.cd=99}})}},20);0")
    ok('Bob and Cat come in',await B.until("!!game.brawl",20) is not None and await C.until("!!game.brawl",20) is not None); await asyncio.sleep(2)
    one=await A.E("M1"); r=[await w.E(MX) for w in W]; ok('three of us: three times the boss, the same on all screens',len(set(r))==1 and 2.8<int(r[0])/one<3.2,one,r)
    ok('everybody sees everybody',all([await w.E("game.brawl.bodies.filter(q=>q.side==='ally').map(q=>q.f.name).sort().join()")=='ANN,BOB,CAT' for w in W]))
    ok('nobody came uninvited',await A.E("game.brawl.bodies.filter(q=>q.side==='ally').length")==3)
    await C.until("['idle','walk'].includes(game.brawl.bodies.find(q=>q.ctl==='p1').state)",8); await key(C,'KeyV'); await asyncio.sleep(2); ok("Cat's man is seen by all three",all([await w.E("game.brawl.bodies.filter(q=>q.called&&!q.gone).map(q=>q.f.name).join()")=='GUS' for w in W]),[await w.E("game.brawl.bodies.map(q=>q.f.name+(q.gone?'-':'')).join()") for w in W])
    # everybody hits the boss for a while: then all three must agree on what is left
    for i in range(10): await asyncio.gather(*[key(w,'KeyC',50) for w in W]); await asyncio.sleep(.25)
    await A.E("FREE=0;game.brawl.bodies.forEach(q=>{if(q.called)q.gone=q.gone});0"); 
    for t in range(8):
        r=await asyncio.gather(*[w.E(HP) for w in W])
        if len(set(r))==1: break
        await asyncio.sleep(.15)
    ok('the same health left everywhere',len(set(r))==1,r)
    await C.E("game.coop.fights.quit();0"); await asyncio.sleep(1.5); r=[await A.E(MX),await B.E(MX)]; ok('Cat leaves with her man: back to a fight for two',r[0]==r[1] and 1.9<int(r[0])/one<2.3 and await A.E("!game.brawl.bodies.some(q=>q.called&&!q.gone)"),r)
    await A.E("clearInterval(IV);game.brawl.outcome='win';game.brawl.endT=0;0"); await asyncio.sleep(4); await clear(W); ok('all back in the street',all([await w.E("game.scene")=='world' for w in W]))
if __name__=='__main__': go(f)
