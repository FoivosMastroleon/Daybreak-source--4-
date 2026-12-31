from paths import *
"""people and drivers react: down, dead, phone calls, police search at the spot, fights, fleeing; crashes"""
import sys; 
from mt_h import *
bad=[]
def ok(c,t):
    P(('  ok  ' if c else '  BAD ')+t)
    if not c: bad.append(t)
async def f(g):
    await setup(g); await g.go('xaravgi',22,20,14)
    await g.E("""window.fresh=()=>{game.busy=false;game.brawl=null;game.scene='world';game.save.wanted=0;game.law.last=null;game.world.ents=game.world.ents.filter(e=>!(e.def&&e.def.roam)&&!e.id.startsWith('cop')&&!e.id.startsWith('t_'));for(const e of game.world.ents)e.hidden=true;game.save.party[0].hp=80;at(22,20,'right');TT()};
      window.person=(ped,x,y)=>{const P=__react.PEDS[ped],id='t_'+Math.random();const e=__react.makeEnt(id,x,y,'down',__react.LOOKS[P.look],{id,x,y,dir:'down',look:P.look,script:'walker',name:P.name,roam:true,ped,wander:0});game.world.ents.push(e);return e};
      window.R=Math.random;0""")
    r=await g.E("""(async()=>{const o={dead:0,ko:0,fight:0,ran:0,call:0,hits:[]};for(let k=0;k<60;k++){fresh();const e=person([0,2,5,1,4,10][k%6],23,20);let n=0;while(n<12&&!(e.downT>0)&&game.scene==='world'&&!game.brawl&&!e.busy||(e.panic>0&&n<12&&!(e.downT>0)&&!game.brawl)){game.player.punchT=0;at(e.x-1,e.y,'right');game.player.punchC=0;game.player.punchAt=-9;__punch.punch(game);step(.2,1/30);await W8();n++}o.hits.push(n);
        if(e.dead)o.dead++;else if(e.downT>0)o.ko++;else if(game.brawl||game.busy||e.mood==='fight')o.fight++;else o.ran++;if(e.callT>0)o.call++;if(game.brawl){game.brawl=null;game.scene='world'}game.waiters=[]}return JSON.stringify(o)})()""")
    P(r); import json; q=json.loads(r); ok(q['dead']>0 and q['ko']>0 and q['fight']>0,'some die, some get up, some fight')
    # dead stays, witness calls, police go to the place
    r=await g.E("""(async()=>{fresh();const e=person(5,23,20),w=person(1,27,20);__react.goDown(game,e,0,1);const o=[e.dead,w.callT>0,TT()];at(5,30,'down');for(const c of [...game.world.cars])if(c.police)c.ready=false;await st(8);o.push(game.wanted.toFixed(1),JSON.stringify(game.law.last),TT(),e.downT);await st(30);o.push('later '+game.wanted.toFixed(1),game.world.ents.includes(e),game.world.ents.filter(q=>q.id.startsWith('cop')).length);return JSON.stringify(o)})()"""); P(r); q=json.loads(r); ok(q[0] and q[1],'a witness phones'); ok(float(q[3])>=2,'two stars'); 
    l=json.loads(q[4]) if q[4]!='null' else {}; ok(abs(l.get('x',0)-23)<3,'they look for you where it happened'); ok(q[8],'he stays down')
    # no witness: found later
    r=await g.E("""(async()=>{fresh();const e=person(5,23,20);__react.goDown(game,e,0,1);const o=[game.wanted];await st(8);const f=person(1,25,21);await st(1);o.push(f.callT>0,e.found);await st(6);o.push(game.wanted.toFixed(1));return JSON.stringify(o)})()"""); P(r); q=json.loads(r); ok(q[1] and q[2],'somebody finds him'); ok(float(q[3])>=1,'and the police come')
    # stop the witness
    r=await g.E("""(async()=>{fresh();const e=person(5,23,20),w=person(4,26,20);__react.goDown(game,e,0,1);__react.goDown(game,w,0,0);await st(5);return JSON.stringify([w.callT,game.wanted.toFixed(1)])})()"""); P(r); ok(json.loads(r)[0]==0,'a witness on the ground phones nobody')
    # a cop sees it
    r=await g.E("""(async()=>{fresh();const c=__react.addCop(game,28,20,1);const e=person(5,23,20);__react.goDown(game,e,0,1);return JSON.stringify([game.wanted.toFixed(1),TT()])})()"""); P(r); ok(float(json.loads(r)[0])>=3,'a cop saw a killing: three stars')
    # get up again
    r=await g.E("""(async()=>{const o={mad:0,run:0};for(let i=0;i<16;i++){fresh();const e=person([3,5][i%2],24,20);__react.goDown(game,e,0,0,.4);if(e.dead)continue;step(.6,1/30);if(e.mad)o.mad++;else if(e.panic>0)o.run++;game.waiters=[]}return JSON.stringify(o)})()"""); P(r); q=json.loads(r); ok(q['mad']>0 and q['run']>0,'back on his feet: comes for you, or runs')
    # crash
    r=await g.E("""(async()=>{const o={honk:0,flee:0,mad:0,phone:0,police:0};for(let i=0;i<40;i++){fresh();const w=game.world;w.resetTraffic(null,true);const c=w.cars.find(c=>!c.police);const v=w.vehicles.find(v=>v.kind==='car');__react.crash(game,c,i%2?120:70);const d=w.ents.find(e=>e.car);if(d&&d.mad)o.mad++;else if(d&&d.callT>0)o.phone++;else if(c.fleeT>0)o.flee++;else o.honk++;game.waiters=[]}return JSON.stringify(o)})()"""); P(r); q=json.loads(r); ok(min(q['honk'],q['flee'],q['mad'],q['phone'])>0,'drivers: honk, flee, get out, phone')
    # the driver who got out goes back to his car
    r=await g.E("""(async()=>{for(let i=0;i<30;i++){fresh();const w=game.world;w.resetTraffic(null,true);await st(2);at(2,40,'down');const c=w.cars.find(c=>!c.police&&!c.turn),n=w.cars.length;__react.crash(game,c,120);const d=w.ents.find(e=>e.car);if(!d)continue;d.mad=null;await st(40);let on=!w.cars.includes(c),x=c.x,y=c.y;for(let k=0;k<40&&!on;k++){await st(1);on=!w.cars.includes(c)||Math.hypot(c.x-x,c.y-y)>8}return JSON.stringify([on,n,w.ents.includes(d),!!d.car,d.backT])}return '[]'})()"""); P(r); q=json.loads(r); ok(q[0] and not q[2],'he gets back in and drives on')   # (his own car: the others come and go between the areas. Not angry: he'd knock you out first)
    # bowled over by a car
    r=await g.E("""(async()=>{const o=[0,0];for(let i=0;i<40;i++){fresh();const e=person(5,24,20);__react.bowled(game,e,0,130);o[e.dead?0:1]++}return JSON.stringify(o)})()"""); P(r); q=json.loads(r); ok(q[0]>15 and q[1]>2,'run over fast: mostly dead')
    P('BAD: '+str(bad) if bad else 'ALL FINE')
if __name__=='__main__': run(f,gfx='cur',w=900,h=660)
