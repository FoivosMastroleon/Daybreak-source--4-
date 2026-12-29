# where is everybody? what the People menu says against who is really standing in the street, every hour, for everyone with a plan
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a,flush=True); v or bad.append(n)
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    print(await E("""(()=>{const L=__people.PEOPLE.map(p=>[p.key,Object.entries(game.maps).flatMap(([m,d])=>d.npcs.filter(n=>n.look===p.look||(n.name||'').toUpperCase()===p.name).map(n=>n.id+'@'+m+(n.showIf?' if '+n.showIf:'')+(n.hideIf?' not '+n.hideIf:''))).join(', '),__sched.nowLine(game,p.key)]);return L.filter(q=>!q[2]).map(q=>q.join(' | ')).join('\\n')})()"""))
    await E("for(const k of ['ch1Done','ch2Start','ch2Done','ch3Start','ch3Done','cg7Back','petarJoined','gameDone','metGiorgio','momCar','momCarDone','ch4Deal','binoCar','ch4Done','o1Start','o1Done','o2Start','o2Done','o3Start','o3Done','riftSeen'])game.set(k);game.set('job_cg7','done');0")
    # 1. every hour: go where the menu says, and look
    r=json.loads(await E("""(async()=>{const bad=[];let n=0;const maps=Object.entries(game.maps).filter(([k,m])=>!m.dream&&k!=='sewers'&&k!=='cave').map(q=>q[0]);
      for(let h=0;h<24;h++){const day=1440*3;game.save.time=day+h*60+31;const want={};game.loadMap('home',2,4,'down');for(const w of __sched.WHO){if(!w.def)continue;want[w.id]=__sched.nowLine(game,w.id)}
        for(const m of [...new Set(__sched.WHO.map(w=>{const q=w.def&&__sched.nowOf(game,w);return q&&q.s&&q.s.m}).filter(Boolean))]){if(m==='home')continue;game.save.time=day+h*60+31;const d=game.maps[m],W=d.warps[0]||{x:3,y:3};game.loadMap(m,W.x,W.y,'down');const nice=d.name.toLowerCase().replace(/(^|\\s)\\S/g,c=>c.toUpperCase());
          for(const w of __sched.WHO){if(!w.def||!want[w.id])continue;const e=game.world.ents.find(e=>e.id===w.id&&!e.hidden),here=!!e,says=want[w.id].endsWith(', '+nice);n++;if(here!==says)bad.push([h,w.id,m,want[w.id],here]);else if(here&&__sched.nowLine(game,w.id)!==want[w.id])bad.push([h,w.id,m,want[w.id],'in place: '+__sched.nowLine(game,w.id)])}}
        await W8()}
      return JSON.stringify([n,bad.length,bad.slice(0,12)])})()""")); ok(f'every hour, {r[0]} looks: the menu is right',r[1]==0,r[1:])
    # 2. stay in one place and let the day go by: after every quarter of an hour the menu agrees with your eyes
    r=json.loads(await E("""(async()=>{const bad=[];let n=0,trav=0;const N=s=>s.toLowerCase().replace(/(^|\\s)\\S/g,c=>c.toUpperCase());
      for(const m of ['xaravgi','casagrande','panorama','clubhouse']){const d=game.maps[m],W=d.warps[0];game.save.time=1440*4+5*60;game.wanted&&(game.save.wanted=0);game.loadMap(m,W.x,W.y,'down');game.fade=game.fadeTarget=0;game.calmT=game.clock+1e5;
        for(let t=0;t<1440;t+=15){game.save.time=1440*4+5*60+t;for(let i=0;i<24;i++){game.busy=false;game.ui.say=game.ui.choice=null;game.later=null;step(1/30,1/30);if(i%6===0)await W8()}
          for(const w of __sched.WHO){if(!w.def)continue;const L=__sched.nowLine(game,w.id);if(!L)continue;const e=game.world.ents.find(e=>e.id===w.id&&!e.hidden);n++;if(/Leaving|Walking through|way home/.test(L))trav++;
            const sayHere=L.endsWith(', '+N(d.name))||/^(Leaving|Walking through|Somewhere|On the way home)/.test(L);if(!!e!==sayHere)bad.push([m,w.id,Math.round((5*60+t)/6)/10%24,L,!!e])}}}
      return JSON.stringify([n,trav,bad.length,bad.slice(0,14)])})()""")); ok(f'a day in four places, {r[0]} looks, {r[1]} of people on their feet',r[2]==0,r[2:])
    # 3. Nile, morning, at home: go there and see him
    r=await E("(()=>{game.save.time=1440*5+9*60;game.loadMap('casagrande',6,7,'up');const e=game.world.ents.find(e=>e.id==='nitsiokan');return __sched.nowLine(game,'nitsiokan')+' | '+(!!e&&!e.hidden)})()"); ok('Nile is at home when it says so',r.endswith('true') and 'At home' in r,r)
    # 4. sleeping in your own bed, fast forward, somebody busy meanwhile
    r=json.loads(await E("""(async()=>{game.save.time=1440*6+13*60;game.loadMap('xaravgi',20,20,'down');const e=game.world.ents.find(e=>!e.hidden&&e.def&&e.def.ped===undefined&&__sched.WHO.some(w=>w.id===e.id));e.busy=true;game.save.time+=600;await fr(.3);e.busy=false;await fr(.3);const bad=[];for(const w of __sched.WHO){if(!w.def)continue;const L=__sched.nowLine(game,w.id),q=game.world.ents.find(e=>e.id===w.id&&!e.hidden);if(L&&!!q!==(L.endsWith('Daybreak Square')&&!/^On the way to/.test(L)||/^(Leaving|Walking through|Somewhere|On the way home)/.test(L)))bad.push([w.id,L,!!q])}return JSON.stringify(bad)})()""")); ok('after ten hours of sleep everybody is where it says',not r,r[:6])
    r=await E("(()=>{let n=0,q=[];for(let t=0;t<1440;t+=3){for(const w of __sched.WHO){if(!w.def)continue;const N=__sched.nowOf(game,w,1440*4+t);if(N.to){n++;if(q.length<3&&!q.some(z=>z.startsWith(w.id)))q.push(w.id+' '+N.from+'>'+N.to.m)}}}return n+' '+q.join(', ')})()"); ok('people take time to get from one area to another',not r.startswith('0'),r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
