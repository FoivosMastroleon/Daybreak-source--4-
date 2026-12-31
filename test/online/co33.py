# online: one of us flies from area to area, on the drug mix and as a hawk; the other one sees him go, and sees him arrive, in the air
from co21 import two
from net_h import *
import net_h
from co30 import key, clear
_ok=net_h.ok
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
OTH="(()=>{const o=[...game.coop.others.values()][0],b=o.b;return JSON.stringify([o.map,!!o.here,!b.hidden,Math.round(b.px/16),Math.round(b.py/16),+(b.z||0).toFixed(1),!!b.flying,b.flyN&&b.flyN[0],b.look&&b.look.formId||(b.form&&b.form.id)||''])})()"
ME="JSON.stringify([game.save.map,Math.round(game.player.px/16),Math.round(game.player.py/16),+(game.flyH||0).toFixed(1),__flight.st,game.form&&game.form.id])"
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');game.set('ch2Start');game.set('seenAvenue');0")
    await warp_all('xaravgi',20,20); await asyncio.sleep(3); await clear([A,B])
    for mode in ('drugs','hawk'):
        for w,o,who in ((B,A,'guest'),(A,B,'host')):
            await warp_all('xaravgi',12,20); await asyncio.sleep(3); await clear([A,B])
            if mode=='drugs': await w.E("game.form=null;__forms.S.id='';__flight.hold=false;game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;0")
            else: await w.E("game.drugT.coke=game.drugT.lsd=game.drugT.pey=0;game.save.flags.forms=['hawk'];__forms.S.e=60;__forms.change(game,'hawk',true);game.hawkGo=true;0")
            await w.until("__flight.st==='fly'",20); await w.E("game.player.px=3*16;0"); await asyncio.sleep(1); a=json.loads(await o.E(OTH)); ok(f'{mode}, {who}: the other sees him up there',a[1] and a[2] and a[5]>5 and a[6],a)
            n0=await w.E("window.LM=0;const _m=game.loadMap.bind(game);if(!game.__lm){game.__lm=1;game.loadMap=(...a)=>{LM++;return _m(...a)}};0")
            await w.pg.keyboard.down('ArrowLeft'); await w.until("game.save.map!=='xaravgi'",25); await w.pg.keyboard.up('ArrowLeft'); await asyncio.sleep(2.5); m=json.loads(await w.E(ME)); ok(f'{mode}, {who}: over there and still flying, nothing loaded',m[0]!='xaravgi' and m[3]>8 and m[4]=='fly' and (mode=='drugs' or m[5]=='hawk') and await w.E("LM")==0,m,await w.E("LM"))
            a=json.loads(await o.E(OTH)); ok(f'{mode}, {who}: still there on the other screen',a[0]==m[0] and a[2],a)
            await o.E(f"game.warp('{m[0]}',{min(m[1],50)},{min(m[2]+2,24)},'down');0"); await o.until(f"game.save.map==='{m[0]}'",20); await asyncio.sleep(3); a=json.loads(await o.E(OTH)); m=json.loads(await w.E(ME)); ok(f'{mode}, {who}: follows, and finds him at the same spot in the air',a[2] and abs(a[3]-m[1])<=1 and abs(a[4]-m[2])<=1 and abs(a[5]-m[3])<1.5 and a[6],a,m)
            await w.E("game.drugT.coke=0;__forms.S.tired=true;game.hawkTired=true;0"); await w.until("__flight.st==='off'",25); await asyncio.sleep(1.5); a=json.loads(await o.E(OTH)); ok(f'{mode}, {who}: comes down for both',not a[6] and (a[5]<1 or a[5]>2.5),a)
    for w,n in ((A,'Ann'),(B,'Bob')): ok(n+': still in the game',await w.E("!!game.coop&&!game.coop.left&&game.scene==='world'"))
if __name__=='__main__': go(f)
