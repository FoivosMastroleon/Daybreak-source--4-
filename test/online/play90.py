# Lake Placebo and Signal Flats: both jobs from the first word to the last with real buttons, the wrong answers, and the two hidden things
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
    await E("game.save.party[0].level=14;game.save.party[0].hp=260;game.set('ch1Done');0")
    await E("""window.W0=__outback.W0;window.TUNE=1;{const s1=window.step;window.step=(t,h)=>{if(!W0.on||!TUNE)return s1(t,h);const n=Math.max(1,Math.round(t*30));for(let i=0;i<n;i++){const e=W0.to-W0.x-W0.v*.35,k=W0.on&&Math.abs(e)>.02?(e>0?'right':'left'):null;if(k)__input.down(k);s1(1/30,1/30);if(k)__input.up(k)}}};0""")
    E2=lambda k: E("game.flag('%s')||0"%k)
    # ---- the lake, before the story starts
    await E("tp('lake',18,38)"); await E("use('pearl')"); await talk([]); q=await lines(); ok('Pearl before her time',len(q)>=1 and not await E2('lkGo'),q)
    await E("game.set('ch2Start');0"); await E("use('pearl')"); await talk(['NOT TODAY']); await lines(); ok('no is no',not await E2('lkGo'))
    for i in ['drplacebo','walter','lkg1']: await E("use('%s')"%i); await talk([]); q=await lines(); ok('talk '+i,len(q)>=1,q)
    await E("use('pearl')"); await talk(["I'LL LOOK"]); q=await lines(1); ok('job taken',await E2('lkGo'),await E("job()+' '+tgt()"))
    # ---- three proofs. The form: wrong first, then right
    r=await E("obj('lkbook')"); await talk(['LIKE A BABY']); q=await lines(); ok('too well for the desk',not await E2('lkbook') and any('too well' in x.lower() or 'need us' in x.lower() for x in q),r+str(q[-2:]))
    r=await E("obj('lkbook')"); await talk(["I DON'T. I LIE",'IN AN ELEVATOR','WHAT DO PEOPLE']); q=await lines(); ok('the book',await E2('lkbook'),r+str(q[-2:]))
    for i in ['lkvalve','lkcrate']:
        for t in range(3):
            if not await E2(i): r=await E("obj('%s')"%i); await talk([]); q=await lines()
        ok('proof '+i,await E2(i),r+str(q[-3:]))
    ok('now Pearl',await E("/Pearl/.test(job())"),await E("job()+tgt()"))
    await E("game.heal();use('pearl')"); await talk([]); q=await lines(1); ok('told her',await E2('lkTold'))
    m0=await E('game.save.money'); await E("use('drplacebo')"); await talk(['KEEP IT'],200); q=await lines(1); ok('the lake is water',await E("!!game.flag('lkDone')&&game.save.bag.miraclewater>=3"),await E("game.save.money-%d+' '+game.flag('lkEnd')+' '+TT()"%m0))
    await E("use('pearl')"); await talk(['BUY THREE']); q=await lines(); ok('two dollars',await E("game.save.bag.miraclewater>=6"),q)
    # ---- the door in the lake: over the stones, a jump at a time
    await E("tp('lake',15,5,'down')"); r=await E("""(async()=>{game.player.dir='down';const L=[];for(let k=0;k<14&&!(game.player.y>=14);k++){__input.down('down');__input.down('b');await st(.12);tap('jump',.05);await st(.7);__input.up('down');__input.up('b');await st(.2);L.push(game.player.x+','+game.player.y)}return L.join(' ')})()"""); ok('across on foot',await E("game.player.y>=14"),r)
    r=await E("obj('door')"); await talk(['LOOK INSIDE']); q=await lines(1); ok('DMT x3',await E("game.save.bag.dmt===3"),r)
    r=await E("obj('door')"); await talk([]); q=await lines(); ok('one a day',await E("game.save.bag.dmt===3"),q)
    a=await E("(async()=>{let ok=0;void game.runScript(async()=>{ok=await game.takeDrug('dmt')});await quiet(20);return ok+' '+game.drugT.dmt.toFixed(1)})()"); q=await lines(1); ok('the Committee',await E("game.drugT.dmt>20&&game.tripAmts().dm>0"),a); await g.shot('p90_dmt',1.5,hud=True)
    r=await E("""(async()=>{const G=game;const L=[];await G.startBattle;void G.runScript(()=>G.startBattle([['goon',3],['goon',3]]));for(let i=0;i<30&&!G.brawl;i++)await st(.1);const b=G.brawl;const s=b?b.slow():0;if(b){for(const m of b.bodies)if(m.side==='foe')m.f.hp=1}await quiet(40);return s})()"""); ok('they are slow',r==0.55,r); await lines()
    # ---- the flats
    await E("game.drugT.dmt=0;tp('flats',24,24)"); await E("use('dot')"); await talk(["I'LL TUNE"]); q=await lines(1); ok('job taken (dot)',await E2('sfGo'),await E("job()+' '+tgt()"))
    await E("window.TUNE=0;0"); r=await E("(async()=>{const o=__outback.RELAY[0];await tp('flats',o.x,o.y+2);const r=await obj('r1');await quiet(6);const on=W0.on;tap('b',.1);await quiet(5);return r+' on '+on})()"); await lines(); ok('you can walk away from the dials',not await E2('sf_r1') and not await E('W0.on'),r); await E("window.TUNE=1;0")
    for i,k in enumerate(['r1','r2','r3']):
        for t in range(3):
            if not await E2('sf_'+k): r=await E("(async()=>{const o=__outback.RELAY.find(q=>q.id==='%s');await tp('flats',o.x,o.y+2);return await obj('%s')})()"%(k,k)); a=await talk([],60); q=await lines()
        ok('relay '+k,await E2('sf_'+k),r+' '+a+str(q[-2:]))
    await E("game.heal();tp('flats',24,24)"); await E("use('dot')"); m0=await E('game.save.money'); await talk(["WHO'S THE MANAGER"],240); q=await lines(1); ok('thank you for calling',await E2('sfDone'),await E("game.save.money-%d+' iron '+game.save.bag.stariron+' '+TT()"%m0))
    for i in ['dot','lurlene','foil1']: await E("use('%s')"%i); await talk(['A SLICE']); q=await lines(); ok('after: '+i,len(q)>=1,q)
    for i in ['console']: r=await E("obj('%s')"%i); await talk([]); q=await lines(); ok('look '+i,len(q)>=1,r+str(q))
    # ---- the star
    await E("tp('flats',38,12)"); r=await E("""(async()=>{const P=__sched.pathTo(game.world,38,12,41,6,game.player,true);return P?P.length:0})()"""); ok('there is a way round the rocks',r>0,r)
    await E("tp('flats',41,6)"); r=await E("obj('sat')"); await talk(['PULL IT','TAKE IT IN HAND']); q=await lines(1); ok('THE STARCALLER',await E("(game.save.party[0].gear||{}).weapon==='starcaller'&&!!game.flag('satGot')"),r); r=await E("obj('sat')"); await talk([]); q=await lines(); ok('only once',await E("!((game.save.gearBag||{}).starcaller>0)"),q)
    P('BAD '+json.dumps(bad) if bad else 'ALL OK'); P('ERR '+str([e for e in g.errs if 'railing' not in e][:6]))
run(f)
