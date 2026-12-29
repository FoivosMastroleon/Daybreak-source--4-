# online: each of us calls his own people into the same fight; nobody comes by himself, nobody is there twice, and both screens agree
from co21 import two
from net_h import *
from co30 import key, clear
import net_h
_ok=net_h.ok
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
CREW="(()=>{const P=game.save.party;P.length=1;const mk=(a,n)=>{const f=JSON.parse(JSON.stringify(P[0]));f.arch=a;f.name=n;f.gear={};delete f.look;f.hp=60;return f};%s.forEach(([a,n])=>game.addToCrew(mk(a,n),true));game.walkWith(null);game.save.respect=400;return P.map(f=>f.name).join()})()"
LIST="JSON.stringify(game.brawl.bodies.filter(q=>!q.gone).map(q=>[q.id,q.side,q.f.name,q.max,Math.round(q.f.hp)]).sort((a,b)=>a[0]-b[0]))"
AI="game.brawl.bodies.filter(q=>!q.gone&&q.called).map(q=>q.f.name).sort().join()"
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');game.set('ch2Start');0")
    print('    ',await A.E(CREW%"[['goon','GUS'],['cop','CAL']]"),await B.E(CREW%"[['panaz','PAT'],['stoner','SID'],['goon','GUS']]"))
    await warp_all('xaravgi',17,22); await asyncio.sleep(3); await clear([A,B]); await asyncio.sleep(1)
    ok('no followers in a shared street',await A.E("!game.follower") and await B.E("!game.follower"))
    await A.E("window.R=null;void game.runScript(async()=>{window.R=await game.startBattle([['gioni',14],['thug',14]],'TEST',50,[]);},'story');0")
    ok('Bob joins',await B.until("!!game.brawl",15) is not None); await asyncio.sleep(2)
    hold="game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.cd=1e9;q.state='idle'}else if(q.ctl!=='ai')q.inv=9});0"
    await A.E("window.IV=setInterval(()=>{const b=game.brawl;if(b)b.bodies.forEach(q=>{if(q.side==='foe'){q.cd=99;if(q.state!=='down')q.f.hp=Math.max(q.f.hp,q.max*.6)}else if(q.ctl!=='ai')q.inv=9})},30);0")
    ok('two Kings, and nobody came uninvited',await A.E(AI)=='' and await B.E(AI)=='',await A.E(LIST)); m=await A.E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()")
    await asyncio.sleep(2.5); await B.until("['idle','walk'].includes(game.brawl.bodies.find(q=>q.ctl==='p1').state)",8)
    await key(B,'KeyV'); await asyncio.sleep(1.5); a,b2=await A.E(AI),await B.E(AI); ok('Bob calls one: both see him',a==b2 and a!='',a,b2)
    ok('enemies got tougher, the same on both screens',await A.E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()")==await B.E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()")!=m,m,await B.E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()"))
    for i in range(3): await key(B,'KeyV',40); await asyncio.sleep(.1)
    await asyncio.sleep(1.8); a,b2=await A.E(AI),await B.E(AI); ok('hammering the button: no doubles',a==b2 and len(a.split(','))==len(set(a.split(','))),a,b2)
    # Ann: her own GUS may come too if there is room, but never more than three in all
    await key(A,'KeyV'); await asyncio.sleep(.4); await key(A,'KeyV'); await asyncio.sleep(1.5); a,b2=await A.E(AI),await B.E(AI); ok('never more than three in all',a==b2 and len(a.split(','))==3,a,b2)
    await B.pg.keyboard.down('KeyV'); await asyncio.sleep(.7)
    pass
    await B.pg.keyboard.press('KeyX'); await B.pg.keyboard.up('KeyV'); await asyncio.sleep(1)
    # Bob sends the first one home (hold the button, first line is 'send off' when nobody else can come)
    print('     scene',[await w.E("JSON.stringify([game.scene,!!game.brawl,game.brawl&&game.brawl.bodies.filter(q=>!q.gone).map(q=>[q.f.name,Math.round(q.x),Math.round(q.y),q.state]),game.ui.toasts?game.ui.toasts.map(t=>t.text||t.t):0,window.R])") for w in (A,B)])
    o=await B.E("game.brawl.orders().map(o=>o.k+' '+o.name).join()"); await B.pg.keyboard.down('KeyV'); await asyncio.sleep(.7); w0=await B.E("game.brawl.wheel"); await B.pg.keyboard.up('KeyV'); await asyncio.sleep(2.4); a2,b2=await A.E(AI),await B.E(AI); ok('Bob sends one home: gone on both',a2==b2 and len(a2.split(','))==2,o,w0,a2,b2)
    # what happens to his people there, happens to them
    await A.E("(()=>{const q=game.brawl.bodies.find(q=>q.called&&!q.gone&&q.by);if(q){q.f.hp=17}})();0"); await asyncio.sleep(.8); r=await B.E("game.save.party.slice(1).map(f=>f.name+Math.round(f.hp)).join()"); ok("Bob's man is hurt in Bob's own crew",await A.E("!game.brawl.bodies.some(q=>q.called&&!q.gone&&q.by)") or any(x[3:].isdigit() and int(x[3:])<=30 for x in r.split(',')),r)
    l1,l2=json.loads(await A.E(LIST)),json.loads(await B.E(LIST)); ok('the same fighters with the same health to give',[x[:4] for x in l1]==[x[:4] for x in l2],l1,l2)
    # Bob leaves: his people go with him
    await B.E("game.coop.fights.quit();0"); await asyncio.sleep(1.5); ok('Bob leaves and takes his people along',await A.E("!game.brawl.bodies.some(q=>q.called&&!q.gone&&q.by)"),await A.E(AI))
    await A.E("clearInterval(IV);game.brawl.outcome='win';game.brawl.endT=0;0"); await asyncio.sleep(4); await clear([A,B]); ok('both back in the street',await A.E("game.scene")=='world' and await B.E("game.scene")=='world')
    ok('nobody lost or gained anybody',await A.E("game.save.party.length")==3 and await B.E("game.save.party.length")==4)
if __name__=='__main__': go(f)
