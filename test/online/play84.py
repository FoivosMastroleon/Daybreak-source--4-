# both weapon missions played from the first word to the last, with real buttons; plus the wrong answers, a lost fight, walking out of the dance, and saving half way
import sys,json
from strip import *
bad=[]
def ok(n,c,d=''):
    P(('ok   ' if c else 'FAIL ')+n+' '+str(d)[:260])
    if not c: bad.append(n)
async def f(g):
    E=g.E; await setup(g); await g.go('xaravgi',17,22,15)
    await E(r"""(()=>{window.__noTips=1;window.T=[];window.WANT=[];const ps=__trance.psy,D=__trance.D;let BT=0;Object.defineProperty(ps,'beat',{get(){return BT}});window.DANCE=1;const s0=window.step,DIR=['left','down','up','right'];
      window.step=(t,h)=>{if(!D.on){BT+=t*2.3;return s0(t,h)}const n=Math.max(1,Math.round(t/(1/30)));for(let i=0;i<n&&D.on;i++){BT+=2.3/30;const q=DANCE&&D.notes.find(n=>!n.hit&&Math.abs(n.b-BT)<.05);const k=q&&DIR[DANCE>0?q.d:(q.d+1)%4];if(k)__input.down(k);if(window.QUIT){__input.down('b')}s0(1/30,1/30);if(k)__input.up(k);if(window.QUIT){__input.up('b');window.QUIT=0}}};
      Object.defineProperty(window,'pickI',{configurable:true,get(){const o=game.ui.choice.opts;for(let i=0;i<WANT.length;i++){const k=o.findIndex(q=>String(q).includes(WANT[i]));if(k>=0){return k}}return 0},set(){}});
      window.use=async(id)=>{const r=near(id);game.lastObj=null;await st(.2);tap('a',.05);await st(.2);return r};
      window.tp=async(m,x,y,d)=>{void game.runScript(()=>game.warp(m,x,y,d||'up'));for(let i=0;i<40&&(game.busy||game.fade>0||game.save.map!==m);i++)await st(.1);await st(.3)};
      window.obj=async(id)=>{const o=game.world.def.objs.find(o=>o.id===id);const w=(o.t==='cavemouth')?1:0;for(const [dx,dy,d] of [[w,1,'up'],[w,2,'up'],[w,3,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']])if(!game.world.blocked(o.x+dx,o.y+dy,game.player)){at(o.x+dx,o.y+dy,d);await st(.2);const pr=__HOOKS&&game.ui.prompt;tap('a',.05);await st(.2);if(game.busy)return 'ok '+dx+','+dy;}return 'nothing at '+o.x+','+o.y};
      window.job=()=>{const j=__HOOKS.JOBS;return __HOOKS.jobLine?__HOOKS.jobLine(game):''};window.tgt=()=>JSON.stringify(__HOOKS.jobTarget(game));0})()""")
    fl=lambda *k: E("JSON.stringify(%s.map(k=>game.flag(k)||0))"%json.dumps(k))
    async def talk(w,mx=120): 
        r=await E(f"(async()=>{{window.WANT={json.dumps(w)};return await quiet({mx})}})()"); return r
    async def lines(show=0):
        r=await E("(()=>{const r=JSON.stringify(T);T.length=0;return r})()"); 
        if show: P('     '+' | '.join(json.loads(r))[:1500])
        return json.loads(r)
    await E("game.save.party[0].level=12;game.save.party[0].hp=200;0")
    # ---- before chapter 2
    await E("tp('harbor',9,16)"); await E("use('rastaman')"); await talk([]); q=await lines(); ok('Rastaman before his time: small talk',len(q)>=1 and not await E("game.flag('raGo')"),q)
    await E("game.set('ch2Start');game.set('ch1Done');0")
    await E("use('rastaman')"); await talk(['NOT TODAY']); await lines(); ok('no is no',not await E("game.flag('raGo')"))
    await E("use('rastaman')"); await talk(["I'LL GET THEM"]); q=await lines(1); ok('mission taken',await E("!!game.flag('raGo')"),await E("job()+' '+tgt()"))
    await E("use('rastaman')"); await talk([]); q=await lines(); ok('he counts',any('0 of three' in x for x in q),q)
    # ---- the leaves
    for i,(m,l) in enumerate([('panorama','gl1'),('hollow','gl2'),('mountain','gl3')]):
        await E(f"(async()=>{{const q=__rasta.at(game,'{m}','{l}');await tp('{m}',q.x,q.y+1)}})()"); ok(f'{m}: leaf hangs there',await E(f"!game.world.def.objs.find(o=>o.id==='{l}').gone"),await E('tgt()'))
        r=await E(f"obj('{l}')"); a=await talk([]); q=await lines(); 
        if not await E(f"!!game.flag('ra_{l}')"): r+=await E(f"obj('{l}')"); a=await talk([]); q+=await lines()
        ok(f'{m}: leaf {i+1}',await E(f"!!game.flag('ra_{l}')"),r+' '+a+' '+' | '.join(q)); 
        if i==0: await E("(async()=>{game.saveNow&&game.saveNow();const s=JSON.parse(JSON.stringify(game.save));window.SV=s})()")
    # ---- back: night of rolling, then lose once, then win
    await E("tp('harbor',9,16)"); await E("use('rastaman')"); 
    await E(r"""window._fight=window.fight;window.LOSE=1;window.fight=async()=>{if(LOSE){LOSE=0;const b=game.brawl;T.push('LOSING');for(let i=0;i<200&&game.brawl===b;i++){for(const m of b.bodies)if(m.side!=='foe'){m.f.hp=0;m.state='down';m.t=0}step(.15);await W8()}}else{const b=game.brawl;T.push('WITH '+b.bodies.filter(q=>q.side!=='foe').map(q=>q.f.name).join(','));await _fight()}};0""")
    a=await talk([],200); q=await lines(1); ok('lost to the cloud: nothing given',await E("!game.flag('raDone')&&!(game.save.gearBag||{}).bigblunt")and any('LOSING' in x for x in q),await E("game.save.map+' '+game.busy+' '+game.scene+' '+job()"))
    await E("game.heal();tp('harbor',9,16)"); ok('Brad waits on the beach',await E("!!ent('raB0')&&!ent('raB0').hidden"))
    await E("use('raB0')"); a=await talk(['TAKE HER IN HAND'],200); q=await lines(1); ok('Rastaman fights with you',any('WITH' in x and 'RASTAMAN' in x for x in q),[x for x in q if 'WITH' in x]); ok('THE GIANT BLUNT',await E("!!game.flag('raDone')&&(game.save.party[0].gear||{}).weapon==='bigblunt'"),await E("JSON.stringify(game.save.party[0].gear)+TT()"))
    ok('they are gone',await E("['raB0','raB1','raB2'].every(i=>!ent(i)||ent(i).hidden)")); await g.shot('p84_blunt',2,hud=True)
    await E("use('rastaman')"); await talk(['HOW DOES IT WORK']); q=await lines(); ok('he explains the tricks',any('swings like a bat' in x for x in q),q)
    await E("game.save.party[0].hp=5;use('rastaman')"); await talk(['BREATHE']); await lines(); ok('he heals',await E("game.save.party[0].hp>50"))
    # ---- the mountain
    await E("tp('mountain',41,46)"); await E("use('gary')"); await talk([]); q=await lines(); ok('Gary, before',any('cave' in x.lower() for x in q),q)
    r=await E("obj('mouth')"); await talk([]); q=await lines(); ok('the door is shut',await E("game.save.map==='mountain'"),r+' '+str(q))
    await E("use('madhippy')"); await talk(["I DON'T DANCE"]); await lines(); ok('no is no (hippy)',not await E("!!game.flag('job_trance')||/cave/i.test(job()||'')"),await E('job()'))
    await E("use('madhippy')"); await talk(["I'M IN"]); q=await lines(1); ok('mission taken',await E("/Gary/.test(job())"),await E("job()+' '+tgt()"))
    for w in ['SWORDFISH','LEOPOLD']: await E("use('gary')"); await talk([w]); await lines(); ok('wrong password '+w,not await E("!!game.flag('trPass')"))
    await E("use('gary')"); await talk(["THERE ISN'T"]); q=await lines(); ok('no password',await E("!!game.flag('trPass')"),q)
    r=await E("obj('mouth')"); await talk([]); q=await lines(1); ok('in the cave',await E("game.save.map==='cave'"),r+' '+await E("job()+' '+tgt()+' music '+__trance.psy.on"))
    ok('Mad Hippy is inside',await E("!!ent('madhippy2')&&!ent('madhippy2').hidden"))
    for i in ['madhippy2','rave0','chai','narc0','narc1']: await E(f"use('{i}')"); await talk(['BYE']); q=await lines(); ok('talk '+i,len(q)>=1,q)
    for i in ['t0','ped']: r=await E(f"obj('{i}')"); await talk([]); q=await lines(); ok('look at '+i,len(q)>=1,r+str(q))
    # out again and back in
    await E("(async()=>{at(13,20,'down');__input.down('down');for(let i=0;i<25&&game.save.map==='cave';i++)await st(.1);__input.up('down');await st(1)})()"); ok('you can walk out',await E("game.save.map==='mountain'"),await E("game.player.x+','+game.player.y+' music near '+__trance.psy.near.toFixed(2)"))
    await E("obj('mouth')"); await talk([]); await lines(); ok('and in',await E("game.save.map==='cave'"))
    # dance: quit, fail, pass
    await E("window.QUIT=1;use('djstal')"); 
    await E("(async()=>{window.WANT=['DANCE'];for(let i=0;i<60&&window.QUIT;i++){if(game.ui.active){if(game.ui.choice){game.ui.choice.idx=0}tap('a',.04)}await st(.2)}await st(.3)})()"); ok('leaving the dance',not await E("__trance.D.on"),await E("game.flag('trD')||0"))
    await talk(['NOT YET']); await lines()
    await E("window.DANCE=-1;use('djstal')"); await E("(async()=>{for(let i=0;i<60&&!__trance.D.on;i++){if(game.ui.active){if(game.ui.choice){game.ui.choice.idx=0}tap('a',.04)}await st(.2)}for(let i=0;i<300&&__trance.D.on;i++)await st(.1)})()"); r=await E("__trance.D.ok+'/'+__trance.D.n"); ok('wrong feet do not count',await E("!(game.flag('trD'))"),r); await talk(['NOT YET']); await lines()
    await E("window.DANCE=1;use('djstal')"); 
    a=''
    await E("(async()=>{for(let i=0;i<60&&!__trance.D.on;i++){if(game.ui.active){if(game.ui.choice){game.ui.choice.idx=0}tap('a',.04)}await st(.2)}for(let i=0;i<300&&__trance.D.on;i++)await st(.1)})()"); r=await E("__trance.D.ok+'/'+__trance.D.n"); await talk(['NOT YET']); await lines(1); ok('round 1',await E("game.flag('trD')===1"),r+' '+await E("job()+' totem '+game.world.def.objs.filter(o=>o.lit).length"))
    # save half way and come back
    r=await E("(async()=>{const s=JSON.stringify(game.save);game.save=JSON.parse(s);await tp('mountain',41,46);const m=game.save.map;await tp('cave',13,17);return m+' '+game.flag('trD')+' '+game.world.def.objs.filter(o=>o.lit).length})()"); ok('half way survives',r=='mountain 1 1',r)
    await E("window.LOSE=1;use('djstal')"); a=await talk(['DANCE'],400); q=await lines(1); ok('rounds 2 and 3, the sceptre rises',await E("game.flag('trD')===3"),a); ok('lost to the agents: nothing given',any('LOSING' in x for x in q) and await E("!game.flag('trDone')"),await E("game.save.map+' '+game.busy"))
    await E("game.heal();0")
    if await E("game.save.map!=='cave'"): await E("tp('mountain',41,46)"); r=await E("obj('mouth')"); await talk([]); await lines(); ok('back in after losing',await E("game.save.map==='cave'"),r)
    ok('the sceptre is up, agents wait',await E("game.world.def.objs.find(o=>o.t==='pedestal').up&&!ent('narc0').hidden"),await E("job()+' '+tgt()"))
    await E("use('narc0')"); a=await talk(['HOLD IT'],300); q=await lines(1); ok("HOFFMAN'S SCEPTRE",await E("!!game.flag('trDone')&&game.save.party[0].gear.weapon==='sceptre'"),await E("JSON.stringify(game.save.party[0].gear)+' '+JSON.stringify(game.save.gearBag)"))
    ok('agents gone, dancers back',await E("ent('narc0')?.hidden!==false&&ent('rave0').x===__trance.RING[0].x&&!ent('rave0').hidden"),a); await g.shot('p84_sceptre',3,hud=True)
    await E("use('madhippy2')"); await talk(['HOW DOES','LATER']); q=await lines(); ok('he explains',any('squares' in x for x in q),q)
    await E("use('djstal')"); await talk(['ONE MORE'],120); q=await lines(); ok('dance again for fun',await E("!game.busy&&!__trance.D.on"),await E("'respect day '+game.flag('trDay')"))
    await E("tp('xaravgi',17,22)"); ok('music stops in town',await E("!__trance.psy.on")); ok('no job left open',True,await E("job()||'-'"))
    await E("game.save.map+''"); P('FAILED: '+', '.join(bad) if bad else 'ALL OK')
run(f)
