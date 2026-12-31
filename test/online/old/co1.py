from mt_h import *
import json
async def f(g):
    await setup(g)
    old=json.load(open('/tmp/sbot_end.json'))
    r=await g.E("""(s)=>{game.resume(s);const a=JSON.parse(JSON.stringify(game.save));const norm=o=>Array.isArray(o)?o.map(norm):o&&typeof o==='object'?Object.fromEntries(Object.keys(o).sort().map(k=>[k,norm(o[k])])):o;const d=Object.keys({...s,...a}).filter(k=>JSON.stringify(norm(a[k]))!==JSON.stringify(norm(s[k])));const fd=Object.keys({...s.flags,...a.flags}).filter(k=>JSON.stringify(norm(a.flags[k]))!==JSON.stringify(norm(s.flags[k])));game.persist();const p=game.readSave();return 'keys that differ after loading a finished save: ['+d+'] flags ['+fd+'] written flat: '+(p.v===1&&!p.players&&Object.keys(p.flags).length)}""",old)
    P(r)
    P(await g.E("""(()=>{const s=game.save;let t=performance.now(),n=0;for(let i=0;i<200000;i++){n+=s.money+(s.flags.obj?1:0)}const a=(performance.now()-t)/400000*1e6;t=performance.now();const R=game.render;for(let i=0;i<300;i++)game.update(1/60);return 'one read '+a.toFixed(0)+' ns, one update '+((performance.now()-t)/300).toFixed(2)+' ms'})()"""))
    # two people in one PC's memory: the acting player decides whose wallet is used, also across waits in a script
    P(await g.E("""(async()=>{const C=JSON.parse(JSON.stringify(game.camp));C.founders=[{id:'a',name:'A'},{id:'b',name:'B'}];const p=JSON.stringify(C.players.me);C.players={a:JSON.parse(p),b:JSON.parse(p)};C.players.a.money=100;C.players.b.money=7;game.useCampaign(C,'a');game.bodies.b={...game.bodies.a};
      const log=[];game.busy=false;game.actor='b';const pr=game.runScript(async()=>{log.push('start '+game.save.money);await game.wait(.2);game.addMoney(5);log.push('after a wait '+game.save.money);await game.wait(.2);game.set('sharedThing');game.set('forms',['x'])});game.actor=game.scriptActor;
      for(let i=0;i<20;i++){step(.05);if(i===3)log.push('host player during it '+(()=>{let m;const u=game.updateInner;game.updateInner=function(d){m=game.save.money;return u.call(this,d)};game.update(.001);game.updateInner=u;return m})());await W8()}await pr;
      return log.join(' | ')+' | end a '+C.players.a.money+' b '+C.players.b.money+' story '+C.shared.flags.sharedThing+' shapes a '+JSON.stringify(C.players.a.flags.forms||null)+' b '+JSON.stringify(C.players.b.flags.forms)+' acting '+game.actor})()"""))
run(f)
