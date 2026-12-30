# the rebuilt cave: everything in it can be reached and looked at, nobody dances inside the furniture, you can sit, and walk out
from ck_h import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await E("game.set('ch2Start');game.set('job_trance','active');game.set('trPass');game.set('trIn');game.set('trD',3);game.set('trDone');0")
    await g.go('cave',14,8,14); await E(ADV); bad=[]
    def ok(n,v,x=''):
        print('ok  ' if v else 'FAIL',n,x,flush=True)
        if not v: bad.append(n)
    r=json.loads(await E("""JSON.stringify((()=>{const w=game.world,W=w.w,H=w.h,seen=new Set(['13,18']),q=[[13,18]];while(q.length){const [x,y]=q.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const X=x+a,Y=y+b,k=X+','+Y;if(X<0||Y<0||X>=W||Y>=H||seen.has(k)||w.solid[Y*W+X])continue;seen.add(k);q.push([X,Y])}}window.__seen=seen;
      const cut=[];for(let y=0;y<H;y++)for(let x=0;x<W;x++)if('dp'.includes(w.def.ground[y][x])&&!w.solid[y*W+x]&&!seen.has(x+','+y))cut.push(x+','+y);
      const inn=[];__trance.RING.forEach((r,i)=>{if(w.solid[r.y*W+r.x])inn.push('in '+i);const c=w.def.ground[r.Y]?.[r.X];if('dp'.includes(c||'X')&&w.solid[r.Y*W+r.X])inn.push('out '+i)});return {cut,inn}})())"""))
    ok('no cut-off corners',not r['cut'],r['cut']); ok('dancers stand free, in the ring and by the walls',not r['inn'],r['inn'])
    for t in ('grotpool','booth','stack','tent','chaistall','drums','geode','orrery','lightstone','teatable','totem','pedestal'):
        q=await E("""(async()=>{const w=game.world,o=w.def.objs.find(o=>o.t==='%s');const z={grotpool:[3,3],tent:[2,2],booth:[2,1],chaistall:[2,1]}['%s']||[1,1];for(const [x,y,d] of [[o.x,o.y+z[1],'up'],[o.x+z[0]-1,o.y+z[1],'up'],[o.x-1,o.y+z[1]-1,'right'],[o.x+z[0],o.y+z[1]-1,'left']]){if(!__seen.has(x+','+y)||w.ents.some(e=>!e.hidden&&e!==game.player&&e.x===x&&e.y===y))continue;at(x,y,d);await adv(4,false);const a=game.findAct();if(!a)continue;game.interact();await adv(6,false);await W8();const s=game.ui.active;for(let i=0;i<14&&(game.ui.active||game.busy);i++){tap('b');await adv(8,false);await W8()}return a.verb+' '+(s?'talks':'silent')+(game.busy?' STUCK':'')}return 'no way in'})()"""%(t,t))
        ok(t,'talks' in q and 'STUCK' not in q,q)
    q=await E("(async()=>{const o=game.world.def.objs.find(o=>o.t==='beanbag');for(const [x,y,d] of [[o.x,o.y+1,'up'],[o.x-1,o.y,'right'],[o.x,o.y-1,'down'],[o.x+1,o.y,'left']]){if(!__seen.has(x+','+y))continue;at(x,y,d);await adv(4,false);const a=game.findAct();if(a&&a.verb==='Sit'){game.interact();await adv(50,false);const s=game.player.sitK>0.5;tap('down');__input.down('down');await adv(40,false);__input.up('down');return 'sat '+s+' up '+!(game.player.sitK>0.5)}}return 'none'})()"); ok('a beanbag',q=='sat true up true',q)
    await E('adv(120,false)'); await E("(async()=>{at(13,19,'down');__input.down('down');for(let i=0;i<30&&game.save.map==='cave';i++){await adv(8,false)}__input.up('down')})()"); await E('adv(90,false)'); m=await E('game.save.map'); ok('and out',m=='mountain',m+' '+await E("JSON.stringify([game.player.px/16,game.player.py/16,game.busy,game.scene,!!game.ui.active,__seat.st,game.player.sitK,game.player.moving])"))
    print('FAILED '+str(bad) if bad else 'ALL OK')
import json
run(f)
