# online, 8.9: swings, missions for everybody, the bus, walking off while a friend talks, scenes everybody sees, weapons and kicks in the street
from co21 import two
from net_h import *
import net_h, sys, json
from co30 import clear
async def key(w,k,ms=80): await w.E(f"__input.down('{k}');0"); await asyncio.sleep(ms/1000); await w.E(f"__input.up('{k}');0"); await asyncio.sleep(.12)
_ok=net_h.ok
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
PL="(()=>{const p=game.player;return [Math.round(p.px*10)/10,Math.round(p.py*10)/10,game.save.map]})()"
async def put(w,x,y,d='down'): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.dir='{d}';p.faceA=undefined;p.moving=false;p.z=p.zFrom=0}})()")
async def go_to(w,m,x,y,d='down'): await w.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'{d}'));0"); await w.until(f"game.save.map==='{m}'&&!game.busy&&game.fade===0",25)
async def cam(w):
    """where his camera is and how far away, after it has had a second to move"""
    await w.shot('co35_cam',24); return await w.E("(()=>{const c=game.r3d.cam.position;return [c.x,c.y,c.z]})()")
close=lambda a,b:max(abs(p-q) for p,q in zip(a,b))<.35
MIR="(()=>{const m=game.ui.mirror;return m?[m.say?m.say.who||'':'',m.say?m.say.text.slice(0,50):'',m.choice?m.choice.opts.length:0,m.choice?m.choice.idx:-1,m.by]:null})()"
SAY="(()=>{const u=game.ui;return u.say?[u.say.who||'',u.say.text.slice(0,50),u.choice?u.choice.opts.length:0,u.choice?u.choice.idx:-1]:null})()"
async def f(b):
    A,B=await two(b); part=sys.argv[1:] or ['swing','map','walk','scene','job','hit']
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');game.set('swingJoke');game.set('seenAvenue');0")
    if 'swing' in part:
        for a,o,n in ((A,B,'host first'),(B,A,'guest first')):
            for sx,side in ((19,-1),(21,1)):
                await warp_all('xaravgi',16,28); await asyncio.sleep(1.5); await clear([A,B]); await put(a,sx,26,'up'); await put(o,sx,27,'up'); await asyncio.sleep(.5)
                await a.E("__sit(game,game.world.def.objs.find(o=>o.t==='swings'));0"); await a.until("__seat.st==='sit'",15); await asyncio.sleep(1); p0=await a.E("[__seat.side,Math.round(game.player.px)]")
                await o.E("__sit(game,game.world.def.objs.find(o=>o.t==='swings'));0"); t=await o.until("__seat.st==='sit'",15); await asyncio.sleep(1.5); p1=await a.E("[__seat.side,Math.round(game.player.px),__seat.st]"); q=await o.E("[__seat.side,Math.round(game.player.px),__seat.st]")
                ok(f'swings, {n}, side {side}: he stays where he is, the other one takes the free one',p0[0]==side and p1[:2]==p0 and q[0]==-side and q[2]=='sit' and abs(q[1]-p1[1])>15,p0,p1,q)
                for w in (A,B): await w.E("__seat.st==='sit'&&(__seat.st='up',__seat.k=1);0")
                await asyncio.sleep(1.5)
        # both at the same moment, on the same one
        await put(A,19,26,'up'); await put(B,19,27,'up'); await asyncio.sleep(.6); await asyncio.gather(*[w.E("__sit(game,game.world.def.objs.find(o=>o.t==='swings'));0") for w in (A,B)]); await asyncio.sleep(6); x=[await w.E("[__seat.side,Math.round(game.player.px),__seat.st]") for w in (A,B)]; ok('both go for the same swing: one each',x[0][0]==-x[1][0] and x[0][2]==x[1][2]=='sit',x)
        for w in (A,B): await w.E("__seat.st!=='off'&&(__seat.st='up',__seat.k=1);0")
        await asyncio.sleep(1.5)
    if 'map' in part:
        for a,o,n in ((A,B,'the host'),(B,A,'the guest')):
            await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B]); await go_to(a,'avenue',20,14); await asyncio.sleep(3); m=[await w.E("[game.save.map,game.coop.mapId()]") for w in (a,o)]; ok(f'{n} goes to another area: each knows where he is',m[0]==['avenue','avenue'] and m[1]==['xaravgi','xaravgi'],m)
            L=[]
            for w in (a,o):
                await w.E("game.runScript(()=>__SCRIPTS.obj_busstop(game),'free');0"); await w.until("!!game.ui.choice",8); L.append(await w.E("game.ui.choice.opts")); 
            here={0:'Grand Avenue',1:'Daybreak Square'}; ok(f'{n} away: both stops go everywhere except where you are',len(L[0])==len(L[1])>8 and set(L[0])^set(L[1])==({x for x in L[0]+L[1] if (x in L[0])!=(x in L[1])}) and len(set(L[0])^set(L[1]))==2,len(L[0]),len(L[1]),sorted(set(L[0])^set(L[1])))
            for w in (a,o): await w.E("(()=>{const c=game.ui.choice;c&&(game.ui.choice=null,c.resolve(c.cancel))})()")
            await asyncio.sleep(1)
        await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B]); R=[]
        for m,x,y in (('avenue',20,14),('panorama',20,20),('kormazSt',9,14)):
            await go_to(A,m,x,y); await asyncio.sleep(3); await clear([A]); R.append(await B.E("[game.save.map,game.coop.mapId()]"))
        await B.E("game.runScript(()=>__SCRIPTS.obj_busstop(game),'free');0"); await B.until("!!game.ui.choice",8); L=await B.E("game.ui.choice.opts"); await B.E("(()=>{const c=game.ui.choice;c&&(game.ui.choice=null,c.resolve(c.cancel))})()"); ok('the host travels through three areas: the other one still knows where he is, and his bus list is whole',all(q==['xaravgi','xaravgi'] for q in R) and 'Daybreak Square' not in L and 'Rust Saints MC' in L,R,L)
    if 'walk' in part:
        for a,o,n in ((A,B,'the host'),(B,A,'the guest')):
            await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B]); w0=await o.E("(()=>{const q=game.world.def.warps.find(q=>!game.maps[q.to].indoor&&!q.cond);return [q.x,q.y,q.dir,q.to]})()")
            await a.E("game.runScript(()=>__SCRIPTS.obj_busstop(game),'free');0"); await a.until("!!game.ui.choice",8); await put(o,w0[0],w0[1],w0[2]); await asyncio.sleep(.4); await o.E(f"__input.down('{w0[2]}');0"); t=await o.until(f"game.save.map==='{w0[3]}'",10); await o.E(f"__input.up('{w0[2]}');0"); ok(f'{n} is choosing a bus: the other one walks to the next area',t is not None,w0,await o.E(PL)); await a.E("(()=>{const c=game.ui.choice;c&&(game.ui.choice=null,c.resolve(c.cancel))})()"); await asyncio.sleep(1.5)
            # the same during a real scene, and what the story has waiting there comes when it's over
            await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B])
            for w in (A,B): await w.E("game.set('seenAvenue',false);0")
            await asyncio.sleep(1); await a.E("game.runScript(async()=>{await game.say('One.','Honey Bob');await game.say('Two.','Honey Bob')},'story');0"); await a.until("!!game.ui.say",8); await go_to(o,'avenue',20,14); await asyncio.sleep(2.5); s=await o.E("[game.save.map,!!game.ui.say,game.busy]"); ok(f'{n} is in a scene: the other one can go, and the next scene waits its turn',s==['avenue',False,False],s)
            h=await a.E("game.ui.toasts.map(t=>t.text)"); ok('nobody is told to hurry',not any('WAITING' in str(x) for x in h),h)
            for i in range(8):
                if not await a.E("game.busy"): break
                await key(a,'a')
            t=await o.until("!!game.ui.say&&/Grand Avenue/.test(game.ui.say.text)",8); ok('now it starts',t is not None,t); m=await a.until("!!(game.ui.mirror&&game.ui.mirror.say)",5); ok('and the one who stayed behind reads along',m is not None,await a.E(MIR)); await clear([A,B]); await asyncio.sleep(1)
    if 'scene' in part:
        for a,o,n in ((A,B,'host'),(B,A,'guest')):
            await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B]); await put(a,20,20,'up'); await put(o,23,21,'left'); await asyncio.sleep(1.5)
            cam0=await cam(o); await a.E("window.RR=null;game.runScript(async()=>{await game.say('First line, for everybody to read. '+'It goes on and on for a while, so that it needs a second page, because nobody in this town can say anything in one breath. '.repeat(3),'Honey Bob');await game.wait(.6);window.RR=await game.ask('Well? What do you say?',['YES','NO','MAYBE'],'Honey Bob',1);await game.say('Fine.','Honey Bob')},'story');0"); await a.until("!!game.ui.say",8); await asyncio.sleep(1.2)
            x,y=await a.E(SAY),await o.E(MIR); ok(f'{n} talks: the other one reads the same line',y and x[:2]==y[:2],x,y); ok('his own camera has not moved',close(cam1:=await cam(o),cam0),(cam0,cam1)); await net_h.shot(o,'co35_'+n) if hasattr(net_h,'shot') else None
            await key(a,'a'); await key(a,'a'); await asyncio.sleep(.6); pg=[await a.E("game.ui.say&&game.ui.say.page"),await o.E("game.ui.mirror&&game.ui.mirror.say&&game.ui.mirror.say.page")]; ok('he turns the page: for both',pg[0]==pg[1] and pg[0],pg)
            x0=await o.E(PL); await o.E("__input.down('down');0"); await asyncio.sleep(.6); w=await o.E("[game.busy,!!game.ui.mirror]"); await o.E("__input.up('down');0"); x1=await o.E(PL); ok('he can walk while he reads, the words stay',x1[1]>x0[1]+4 and w==[False,True],x0,x1,w)
            for i in range(14):
                if await a.E("!!game.ui.choice"): break
                await key(a,'a'); await asyncio.sleep(.15)
            await key(a,'down'); await key(a,'down'); await asyncio.sleep(.7); x,y=await a.E(SAY),await o.E(MIR); ok('the answers, and the one he is on',y and y[2]==3 and y[3]==x[3]==2,x,y)
            await key(o,'down'); await asyncio.sleep(.3); ok('the one who watches cannot choose for him',(await a.E(SAY))[3]==2 and await a.E("window.RR===null")); await key(a,'a'); await asyncio.sleep(.5); ok('his answer counts',await a.E("window.RR")==2); await key(a,'a'); await key(a,'a'); await asyncio.sleep(1.2); ok('over: the box is gone',await o.E(MIR) is None,await o.E(MIR)); await clear([A,B])
            # from another area, and from the other end of the street
            await go_to(o,'avenue',20,14); await asyncio.sleep(1.5); await clear([A,B]); await a.E("game.runScript(async()=>{await game.say('Can you hear me over there?','Honey Bob')},'story');0"); await a.until("!!game.ui.say",8); await asyncio.sleep(1); ok('from another area: he reads it too',(await o.E(MIR) or ['',''])[1].startswith('Can you hear'),await o.E(MIR)); await clear([A,B])
        # the short film of a mission
        await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B]); await A.E("game.set('mi_king',false);game.runScript(async()=>{game.objective('Go to the Smokehouse. Johnny Brisket is waiting.')},'story');0"); t=await A.until("!!game.cine",10); u=await B.E("[!!game.cine,game.busy]"); ok('a mission starts: the film is for the one who started it, the other keeps his camera',t is not None and u==[False,False],t,u)
        for i in range(30):
            if not (await A.E("!!game.cine") or await B.E("!!game.cine")): break
            for w in (A,B): await key(w,'a')
        await clear([A,B]); await asyncio.sleep(1)
    if 'job' in part:
        await warp_all('xaravgi',20,20); await asyncio.sleep(1.5); await clear([A,B])
        for a,o,j in ((A,B,'dog'),(B,A,'souvlaki')):
            await a.E(f"game.runScript(async()=>{{game.set('job_{j}','active');game.track('job:{j}')}},'story');0"); await asyncio.sleep(2); x=[await w.E("[game.trackKey(),game.ui.objLine,JSON.stringify(game.guideTile())]") for w in (a,o)]; ok(f'a job taken by one ({j}): the arrow and the line for both',x[0][0]==x[1][0]=='job:'+j and x[0][1]==x[1][1] and x[1][1].startswith('JOB'),x)
        await A.E("game.runScript(async()=>{game.objective('Collect Johnny\\'s \"rent\": the kiosk.')},'story');game.set('mi_rent');0"); await asyncio.sleep(2); await clear([A,B]); x=[await w.E("[game.trackKey(),game.ui.objLine]") for w in (A,B)]; ok('a new part of the story: both follow the story again',x[0][0]==x[1][0]=='story' and x[0][1]==x[1][1],x)
        await clear([A,B]); await A.E("game.guideOverride=()=>({x:33,y:9});0"); await asyncio.sleep(1); t=await B.E("game.guideTile()"); await A.E("game.guideOverride=null;0"); ok('a moving target of one is the target of the other',t and t['x']==33 and t['y']==9,t)
    if 'hit' in part:
        for a,o,n in ((A,B,'host'),(B,A,'guest')):
            await warp_all('xaravgi',25,17); await asyncio.sleep(1.5); await clear([A,B]); await put(a,25,17,'right'); await put(o,24,19,'up'); await a.E("game.save.party[0].gear={weapon:'bat'};0"); await asyncio.sleep(1.2)
            await a.E("__input.down('x');0"); t=await o.until("[...game.coop.others.values()].some(q=>q.b.arm==='bat'&&q.b.punchT>0)",4); await a.E("__input.up('x');0"); print('   ',await a.E("JSON.stringify([game.busy,game.scene,!!game.brawl,game.player.moving,game.player.jumpT,game.player.kickT,game.player.punchT,game.fade,game.ui.active,!!game.pause,!!game.cine,game.save.party[0].gear,game.save.map,__seat.st,!!game.drive,game.player.downT,game.wanted,[...game.coop.others.values()].map(q=>[q.busy,q.map])])"),flush=True); ok(f'{n} swings a bat: the other one sees it',t is not None)
            await asyncio.sleep(1.2); await a.E("game.save.party[0].gear={};0"); H=A if await A.E("game.coop.host") else B; id=await H.E("""(()=>{const P=__react.PEDS[5],id='t_k'+Math.floor(Math.random()*1e6),e=__react.makeEnt(id,27,17,'down',__react.LOOKS[P.look],{id,x:27,y:17,dir:'down',look:P.look,script:'walker',name:P.name,roam:true,ped:5,wander:0});e.busy=false;e.wanderT=99;game.world.ents.push(e);window.KK=e;return id})()"""); await asyncio.sleep(1); await put(a,25,17,'right'); await asyncio.sleep(.4)
            x=await a.E(f"(()=>{{const e=game.world.ents.find(e=>e.id==='{id}');return e&&[e.px,e.py,!!e.hidden]}})()"); kk=await a.E("(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));for(let n=0;n<4;n++){__input.down('jump');for(let i=0;i<60&&!(game.player.jumpT>0);i++)await w(8);__input.up('jump');__input.down('x');for(let i=0;i<40&&!(game.player.kickT>0);i++)await w(8);__input.up('x');if(game.player.kickT>0)return n+1;await w(700)}return 0})()"); t=await o.until("[...game.coop.others.values()].some(q=>q.b.kickT>0)",3); d=await H.until("KK.downT>0",4); ok(f'{n}: a flying kick, seen by the other one, and the man is on the floor',t is not None and d is not None,x,kk,t,d)
    for w,n in ((A,'Ann'),(B,'Bob')): ok(n+': still in the game',await w.E("!!game.coop&&!game.coop.left"))
if __name__=='__main__': go(f)
