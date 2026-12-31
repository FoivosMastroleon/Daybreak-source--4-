# 8.6 offline: the King gets no strangers, you choose who comes, who goes and who walks with you; guards, dodges and bosses
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a,flush=True); v or bad.append(n)
FR="window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};window.AL=()=>game.brawl.bodies.filter(b=>b.side==='ally'&&!b.gone).map(b=>b.f.name+':'+b.ctl).join();window.endF=async(o='win')=>{const b=game.brawl;b.outcome=o;b.endT=0;for(let i=0;i<60&&(game.brawl||game.busy);i++){await fr(.1);if(game.ui.say||game.ui.choice){__input.down('b');await fr(.05);__input.up('b')}}};0"
START="window.start=async(team,opts={},tr)=>{game.busy=false;game.wanted&&(game.save.wanted=0);window.RES=0;void game.runScript(async()=>{window.RES=await game.startBattle(team,tr,0,[],opts)});for(let i=0;i<60&&!game.brawl;i++)await fr(.05);await fr(.2);game.brawl.bodies.forEach(q=>{if(q.side==='foe'){q.cd=1e9;q.f.hp=q.max=90000}});return AL()};window.hold=async(n,dir='down')=>{__input.down('y');await fr(.35);for(let i=0;i<n;i++){__input.down(dir);await fr(.05);__input.up(dir);await fr(.05)}const L=game.brawl.orders().map(o=>o.k+' '+o.name).join();const w=game.brawl.wheel;__input.up('y');await fr(.2);return L+'#'+w};window.tapY=async()=>{__input.down('y');await fr(.05);__input.up('y');await fr(.25)};0"
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await E(FR); await E(START); await g.go('xaravgi',22,20,13); await E("game.r3d.render=()=>{};0")
    N="JSON.stringify([game.world.ents.length,game.world.ents.filter(e=>e.def&&!e.hidden).length])"
    before=await E(N)
    # ---- the King, with nobody hired
    await E("game.save.respect=400;game.save.party.length=1;0")
    r=[await E(f"(async()=>{{const a=await start([['thug',5],['thug',5]],{{street:true}});await fr(2);const b=AL();await endF();return a+'/'+b}})()") for i in range(5)]
    ok('King, no crew: five fights, nobody turns up',all(x=='MARS:p1/MARS:p1' for x in r),r); ok('no new people in the street',before==await E(N),before,await E(N))
    ok('and nobody follows',await E("!game.follower"))
    # ---- four people hired, none asked to walk along
    await E("(()=>{const P=game.save.party,mk=(a,n)=>{const f=JSON.parse(JSON.stringify(P[0]));f.arch=a;f.name=n;f.gear={};f.xp=0;delete f.look;return f};for(const [a,n] of [['goon','GUS'],['cop','CAL'],['panaz','PAT'],['stoner','SID']])game.addToCrew(mk(a,n));game.heal&&game.heal();game.walkWith(null)})();0")
    ok('hired people do not tag along',await E("game.save.party.length===5&&!game.follower"),await E("game.save.party.map(f=>f.name).join()"))
    r=await E("start([['thug',5],['thug',5]],{street:true})"); ok('and do not join by themselves',r=='MARS:p1',r)
    r=await E("hold(2)"); ok('holding Y lists them, the third one comes',r.startswith('call GUS,call CAL,call PAT,call SID') and 'PAT:ai' in await E("AL()"),r,await E("AL()"))
    m1=await E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()")
    await E("tapY()"); await E("tapY()"); await E("tapY()"); a=await E("AL()"); ok('a King can have three at once, never a fourth, nobody twice',a.count(':ai')==3 and len(set(a.split(',')))==4,a)
    m2=await E("game.brawl.bodies.filter(q=>q.side==='foe').map(q=>q.max).join()"); ok('more of us, tougher enemies',int(m2.split(',')[0])>int(m1.split(',')[0]),m1,m2)
    await E("game.brawl.bodies.find(q=>q.f.name==='PAT').f.hp=20;for(const k in game.brawl.bag)delete game.brawl.bag[k];window.PT=game.brawl.bodies.find(q=>q.f.name==='PAT');0"); print('     ',await E("PT.f===game.save.party.find(f=>f.name==='PAT')"),await E("PT.f.hp")); r=await E("hold(0)"); ok('holding offers to send them off',r.startswith('home '),r); await E("fr(1.4)"); a=await E("AL()"); print('     ',await E('PT.f.hp+PT.state+PT.max+game.brawl.floaters.map(f=>f.text).join()')); ok('the one you send goes',a.count(':ai')==2,a)
    r=await E("hold(1)") if 'PAT' not in a else '-'; ok('hurt people stay hurt',await E("game.save.party.find(f=>f.name==='PAT').hp<=20"),await E("game.save.party.map(f=>f.name+f.hp).join()"))
    await E("endF()"); ok('after the fight they are home again',await E("!game.follower&&game.save.party.length===5"))
    # ---- before the King
    await E("game.save.respect=20;game.save.party.forEach(f=>f.hp=999);0"); await E("start([['thug',5]],{street:true})"); await E("tapY()"); await E("tapY()"); a=await E("AL()"); ok('a known face: one at a time',a.count(':ai')==1,a)
    await E("game.brawl.bodies.find(q=>q.ctl==='ai'&&q.side==='ally').f.hp=0;const _q=game.brawl.bodies.find(q=>q.ctl==='ai'&&q.side==='ally');_q.state='down';0"); r=await E("game.brawl.waiting().length+' '+!!game.brawl.reserve"); ok('he is knocked out: you can call another',r=='3 true',r); await E("endF()")
    # ---- who walks with you
    await E("game.walkWith(game.save.party[3]);0"); ok('PAT walks with me',await E("!!game.follower&&game.walker().name")=='PAT'); await E("start([['thug',5]],{street:true})"); ok('but waits for the sign',await E("AL()")=='MARS:p1'); await E("tapY()"); ok('and a tap brings him first','PAT:ai' in await E("AL()")); await E("endF()"); ok('still with you after it',await E("game.walker().name")=='PAT' and await E("!!game.follower"))
    await E("(()=>{const f=game.save.party[3];f.gear={weapon:'bat'};game.save.gearBag={};game.letGoOf(f)})();0"); ok('sent away: gone, gear back, nobody takes his place',await E("game.save.party.length===4&&game.save.gearBag.bat===1&&!game.follower"))
    await E("game.addTamaloo();0"); ok('Tank, from the story, walks with you',await E("game.walker().name+!!game.follower")=='TANKtrue')
    s=await E("JSON.stringify(game.save.party.map(f=>[f.name,f.walk||0]))"); await E("game.persist();0"); ok('and it is saved','["TANK",1]' in s,s)
    # an old save, never asked: the second one still walks along
    await E("(()=>{delete game.save.flags.crewPick;game.save.party.forEach(f=>delete f.walk);game.placeFollower()})();0"); ok('an old save keeps its follower',await E("game.walker().name")=='TANK')
    # ---- the story's own allies
    await E("game.save.respect=400;0"); r=await E("start([['viking',9],['nio',8]],{allies:[['goon',5],['kormaz',5]]},'INKWELL')"); ok('allies the story gives are still there',r.count(':ai')==2,r); await E("endF()")
    # ---- guards and dodges
    await E("(()=>{game.save.party=[game.save.party[0]];const P=game.save.party[0];P.level=30;P.hp=999})();0"); await E("start([['cop',30]],{street:true})")
    G="(async()=>{const b=game.brawl,m=b.bodies[0],q=b.bodies.find(q=>q.side==='foe');m.f.hp=m.max;q.x=m.x+8;q.y=m.y;q.dir='left';q.ang=Math.PI;q.state='guard';q.t=0;q.dur=9;q.held_=0;m.dir='right';m.ang=0;const h=q.f.hp;const seen=[];for(let i=0;i<8&&q.state==='guard';i++){q.inv=0;q.x=m.x+8;q.y=m.y;__input.down('a');await fr(.05);__input.up('a');await fr(.3);seen.push(q.state+Math.round(h-q.f.hp))}return seen.join()})()"
    r=await E(G); ok('a guard stops the first punches, then breaks',r.startswith('guard') and 'hurt' in r,r)
    r=await E("(async()=>{const b=game.brawl,m=b.bodies[0],q=b.bodies.find(q=>q.side==='foe');q.cd=1e9;q.state='idle';await fr(.6);m.state='idle';m.inv=2;q.cd=1e9;q.x=m.x-8;q.y=m.y;q.dir='left';q.ang=Math.PI;q.state='guard';q.t=0;q.dur=9;q.inv=0;q.held_=0;q.turnT=b.t+9;m.dir='left';m.ang=Math.PI;const h=q.f.hp;__input.down('a');await fr(.05);__input.up('a');await fr(.25);return q.state+' '+(h-q.f.hp)})()"); ok('from behind it does nothing for him',r.startswith('hurt') or int(r.split()[1])>20,r); await E("endF()")
    # ---- a boss: three rounds, no single blow decides it
    await E("(()=>{const P=game.save.party[0];P.gear={weapon:'bigblunt'};P.gearLv={weapon:5};P.hp=999})();0"); await E("start([['gioni',30]],{},'KING JOHNNY')")
    r=await E("(async()=>{const b=game.brawl,m=b.bodies[0],q=b.bodies.find(q=>q.side==='foe');q.f.hp=q.max=2000;let most=0;for(let i=0;i<40;i++){q.inv=0;q.state='idle';const h=q.f.hp;b.damage(m,q,300,1,m.x,m.y);most=Math.max(most,h-q.f.hp)}return JSON.stringify([most/q.max,q.phase,b.floaters.map(f=>f.text).filter(t=>/ROUND|SERIOUS|ENOUGH/.test(t))])})()"); ok('no blow takes more than a tenth of a boss, and he changes',float(r[1:].split(',')[0])<=.1 and ',2,' in r,r); await E("endF()")
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
