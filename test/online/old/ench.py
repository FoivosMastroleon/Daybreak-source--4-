"""enchanting: menu, prices, powers, glow, finishers, the rift"""
import sys,json; sys.path.insert(0,'/home/claude')
from mt_h import *
bad=[]
def ok(c,t):
    P(('  ok  ' if c else '  BAD ')+t)
    if not c: bad.append(t)
async def f(g):
    await setup(g); shots='shots' in sys.argv; E=g.E
    await g.go('xaravgi',24,20,20.5); await E("game.world.ents.forEach(e=>e.hidden=true);game.busy=false;game.save.money=99999;for(const k of ['stariron','moonglass','dreamglass'])game.save.bag[k]=400;const p=game.save.party[0];p.level=30;p.hp=9999;p.gear={weapon:'bat',outfit:'leather',shoes:'sneakers'};0")
    pick="async(re)=>{for(let i=0;i<120;i++){const c=game.ui.choice;if(c){const k=c.opts.findIndex(o=>re.test(o));if(k<0)return 'no '+re+' in '+c.opts.join('/');c.idx=k;step(.1,1/30);tap('a',.05);step(.1,1/30);await W8();return 'ok'}if(game.ui.say)tap('a',.05);step(.1,1/30);await W8()}return 'never'}"
    await E("window.pk="+pick+";0")
    await E("game.set('enchTip');game.runScript(()=>__HOOKS.enchant(game,'Gladys Scrap'));0"); await E("st(.4)")
    if await E("game.save.party.length>1"): await E("pk(/MARS/)")
    await E("st(.3)")
    if shots: await g.shot('en_list',1,hud=True)
    r=await E("pk(/BASEBALL/)"); ok(r=='ok','picks the bat '+r); await E("st(.3)")
    r=await E("pk(/^EMBER/)"); await E("st(2)"); ok(await E("JSON.stringify(game.save.party[0].ench)")=='{"bat":{"k":"star","n":1}}','bat: EMBER I '+str(r)); ok(await E("game.save.bag.stariron")==397 and await E("game.save.money")<99999,'pays 3 star iron and money')
    for i in range(2): await E("st(.4)"); r=await E("pk(/EMBER/)"); await E("st(2)")
    await E("st(.3)")
    if shots: await g.shot('en_bat',1,hud=True)
    for i in range(2): await E("st(.4)"); r=await E("pk(/EMBER/)"); await E("st(2)")
    ok(await E("game.save.party[0].ench.bat.n")==5,'bat to level V'); await E("st(.3)"); o=await E("(async()=>{for(let i=0;i<40&&!game.ui.choice;i++){step(.1,1/30);await W8()}return game.ui.choice.opts.join('/')})()"); ok('EMBER VI' not in o and 'DAYBREAK' not in o,'V is the top before the end: '+o)
    await E("game.set('gameDone',1);0"); await E("pk(/BACK/)"); await E("st(.4)"); await E("pk(/BASEBALL/)"); await E("st(.4)"); o=await E("game.ui.choice.opts.join('/')"); ok('EMBER VI' in o and 'DAYBREAK' in o,'after the end: '+o)
    r=await E("pk(/DAYBREAK/)"); await E("st(2.2)"); ok(await E("game.save.party[0].ench.bat.k")=='dawn','bat: DAYBREAK '+str(r))
    await E("(async()=>{for(let i=0;i<8&&game.busy;i++){if(game.ui.choice){game.ui.choice.idx=game.ui.choice.cancel;tap('a',.05)}await st(.3)}})()"); ok(not await E("game.busy"),'leaves the menu')
    await E("game.set('fights',9);0")
    # powers in a fight
    for k in ['star','moon','dream','dawn']:
        r=await E("""(async()=>{const o={};const p=game.save.party[0];p.ench={bat:{k:'%s',n:5},leather:{k:'%s',n:5}};p.hp=9999;game.runScript(async()=>{window.RES=await game.startBattle([['hooligan',30],['thug',30],['goon',30]],undefined,0,[],{})});await st(.6);const b=game.brawl;b.queue=[];for(let i=0;i<60&&b.bodies.filter(q=>q.side==='foe').length<3;i++)await st(.1);const m=b.bodies[0],F=b.bodies.filter(q=>q.side==='foe');F.forEach((q,i)=>{q.x=m.x+9+i*2;q.y=m.y+(i-1)*4;q.state='idle';q.max=q.f.hp=9000;q.inv=0});m.dir='right';m.ang=0;m.f.hp=Math.round(m.max*.5);const h0=m.f.hp,T=[];let seen={};
          for(let n=0;n<9;n++){F.forEach((q,i)=>{if(q.state!=='down'){q.x=m.x+9+i*2;q.y=m.y+(i-1)*4;q.cd=9;q.inv=0}});m.state='idle';m.cd=0;m.combo=2;m.comboT=1;m.inv=9;b.startAttack(m);await st(.5);for(const q of F){if(q.burnT>0)seen.burn=1;if(q.slowT>0)seen.slow=1;if(q.stopT>0)seen[q.stopK]=1}for(const x of b.floaters)if(x.text[0]==='\\u200b')seen.ring=1;if(%d&&n===2)break}
          return JSON.stringify([seen,m.f.hp-h0,F.map(q=>9000-q.f.hp),m.pw.taken.toFixed(2),m.pw.pace.toFixed(2)])})()"""%(k,k,1 if shots else 0)); q=json.loads(r); s=q[0]
        ok(s.get('ring') and (s.get('burn') if k in('star','dawn') else 1) and (s.get('slow') if k in('moon','dawn') else 1) and (s.get('dream') if k=='dream' else 1) and (q[1]>0 if k in('dream','dawn') else 1),f'{k}: {r}')
        if shots:
            await E("(()=>{const b=game.brawl,m=b.bodies[0];b.bodies.filter(q=>q.side==='foe').forEach((q,i)=>{q.x=m.x+10+i*2;q.y=m.y+(i-1)*6;q.cd=9;q.inv=0});m.state='idle';m.cd=0;m.combo=2;m.comboT=1;b.startAttack(m);step(.16,1/30)})()"); await g.shot('en_f_'+k,5,hud=True)
        await E("game.brawl.bodies.filter(q=>q.side==='foe').forEach(q=>{q.f.hp=0;q.state='down';q.t=0});st(6)"); await E("quiet(20)")
    # second life
    r=await E("""(async()=>{const p=game.save.party[0];p.ench={leather:{k:'dream',n:3}};p.hp=50;game.runScript(async()=>{await game.startBattle([['hooligan',30]],undefined,0,[],{})});await st(1);const b=game.brawl,m=b.bodies[0],f=b.bodies.find(q=>q.side==='foe');m.f.hp=1;m.inv=0;b.damage(f,m,50,1,f.x,f.y);const a=m.f.hp;m.f.hp=1;m.inv=0;b.damage(f,m,50,1,f.x,f.y);const c=m.f.hp;m.f.hp=99;m.state='idle';f.f.hp=0;f.state='down';f.t=0;await st(5);return JSON.stringify([a,c])})()"""); q=json.loads(r); ok(q[0]>1 and q[1]==0,'back on his feet once: '+r); await E("quiet(20)")
    if shots:
        for k in ['star','moon','dream','dawn']:
            await g.go('xaravgi',24,20,{'star':14,'moon':21,'dream':14,'dawn':21}[k]); await E("game.world.ents.forEach(e=>e.hidden=true);game.save.party[0].ench={bat:{k:'%s',n:5},leather:{k:'%s',n:5},sneakers:{k:'%s',n:5}};0"%(k,k,k)); await E("st(.5)"); await g.shot('en_s_'+k,14,hud=True)
    # the rift
    await g.go('xaravgi',24,20,21); await E("game.world.ents.forEach(e=>e.hidden=true);game.busy=false;0")
    r=await E("(()=>{const s=new Set();const d0=game.save.time;const o=[];for(let d=0;d<30;d++){game.save.time=d0+d*1440;const q=__rift.riftOf(game);o.push(q?q.map:null);if(q)s.add(q.map)}game.save.time=d0;return JSON.stringify([o.filter(x=>!x).length,s.size])})()"); q=json.loads(r); ok(q[0]==0 and q[1]>=7,'30 days: '+r)
    await E("(async()=>{game.save.party[0].level=60;game.save.party[0].hp=99999;game.save.party[0].ench={bat:{k:'dawn',n:8},leather:{k:'star',n:8}};at(24,20,'up');await __rift.here(game);await st(.5)})()")
    if shots: await g.shot('rift',8,hud=True)
    v=await E("(()=>{const r=game.rift;for(const [a,b,d] of [[0,1,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']])if(!game.world.blocked(r.x+a,r.y+b,game.player)){at(r.x+a,r.y+b,d);break}const a=game.findAct();if(!a)return 'none';window.pickI=[0,0,1];window.B0=JSON.stringify(game.save.bag);a.run();return a.verb})()"); ok(v=='Step in','the Y: '+str(v))
    q=await E("(async()=>{let n=0;const T0=[];for(let i=0;i<3000;i++){await W8();if(game.scene==='brawl'){const b=game.brawl;b.bodies.forEach(q=>{if(q.side==='foe'&&q.f.hp>0&&q.state!=='enter'){if(!T0.includes(q.name))T0.push(q.name);q.f.hp=0;q.state='down';q.t=0}else if(q.ctl==='p1')q.f.hp=q.max});step(.3,1/30);continue}if(game.ui.choice){game.ui.choice.idx=pickI.length?pickI.shift():1;tap('a',.05);step(.2,1/30);continue}if(game.ui.say){tap('a',.05);step(.1,1/30);continue}step(.2,1/30);if(!game.busy&&i>10&&++n>5)break}return JSON.stringify([T0,game.flag('riftLv'),game.flag('riftDay')===game.day,game.busy,game.save.bag.stariron+game.save.bag.moonglass+game.save.bag.dreamglass-Object.entries(JSON.parse(B0)).filter(q=>['stariron','moonglass','dreamglass'].includes(q[0])).reduce((a,q)=>a+q[1],0)])})()"); P(q); r=json.loads(q); ok(r[1]==2 and r[2] and not r[3] and r[4]>15,'two levels down, closed, crystals in the pocket')
    ok(await E("!__rift.riftOf(game)"),'no second one today')
    P('BAD: '+str(bad) if bad else 'ALL FINE')
run(f,gfx='cur' if 'shots' not in sys.argv else 'cine',w=900,h=660)
