# 9.3: jumping in a fight is real: onto bushes, benches and parked cars, over fences, and the others come after you. Solo; the online half is co93.py
from mt_h import *
import sys
bad=[]
def ok(n,c,x=''): print(('ok   ' if c else 'FAIL ')+n,x,flush=True); (None if c else bad.append(n))
JS="""window.NF=1;
 // start an open fight here and keep the gang quiet (or not)
 window.brawl93=async(n,calm)=>{game.set('fights',9);void game.runScript(()=>game.startBattle(Array(n).fill(['thug',4]),undefined,0,[],{street:true}));for(let i=0;i<60&&!game.brawl;i++){await W8();step(1/30)}step(.1);const b=game.brawl;if(calm)for(const o of b.bodies)if(o.side==='foe'){o.ctl='x';o.inv=99}if(calm){b.follow=()=>{};const w=game.world;b.bx0=0;b.by0=0;b.bx1=w.w*16;b.by1=w.h*16;b.tw=w.w*2;b.th=w.h*2;b.ok=null;b.fields.clear();b.untangle=()=>{}}return b.bodies.length};
 // every thing of this kind with free ground on a side and nothing behind it: [x, y of a free spot for the feet, direction]
 window.spots93=(t,far)=>{const b=game.brawl,w=game.world,L=[];for(const s of new Set(w.shapeAt.flat())){if(s.t!==t)continue;const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;for(const [dx,dy,k] of [[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']]){const x=dx?(dx>0?s.x0-6:s.x1+6):cx,y=dy?(dy>0?s.y0-6:s.y1+6):cy;if(b?b.room(x,y+4.5)&&b.room(x-dx*6,y+4.5-dy*6):true)L.push([x,y+4.5,k,cx,cy])}}return L};
 window.go93=(x,y)=>{const b=game.brawl,m=b.bodies[0];m.x=x;m.y=y;m.h=m.hv=0;m.state='idle';m.jumpT=0;m.mx=m.my=m.vx=m.vy=0;b.follow(0.01);m.x=x;m.y=y;step(1/30)};
 window.leap93=(k,run,s=0.75)=>{const m=game.brawl.bodies[0];__input.down(k);if(run)__input.down('run');step(1/30);__input.down('jump');step(1/30);__input.up('jump');let hi=0;for(let t=0;t<s;t+=1/30){step(1/30);hi=Math.max(hi,m.h||0);if(m.landed&&m.h>0&&!(m.jumpT>0))break}__input.up(k);if(run)__input.up('run');step(.2);return [+(m.h||0).toFixed(2),+(m.hv||0).toFixed(2),+hi.toFixed(2)]};0"""
async def f(g):
    part=sys.argv[1:] or ['xaravgi','panorama','ai']
    await setup(g); await g.E(JS)
    for area,kinds in (('xaravgi',['bush','bench','hedge']),('panorama',['bush','bench'])):
        if area not in part: continue
        await g.go(area,20,20,15); await g.E("brawl93(1,true)")
        for t in kinds:
            L=await g.E(f"spots93('{t}')"); n=good=off=0; fail=[]
            for x,y,k,cx,cy in L[:26]:
                await g.E(f"go93({x},{y})"); m=await g.E("game.brawl.bodies[0].h||0"); r=await g.E(f"leap93('{k}')"); n+=1; fine=r[0]>0.2 and abs(r[0]-r[1])<.1; good+=fine
                if not fine: fail.append([round(x/16,1),round(y/16,1),k,r])
                elif 1:   # and walk down again on the side he came from
                    o={'left':'right','right':'left','up':'down','down':'up'}[k]; q=await g.E(f"(()=>{{const m=game.brawl.bodies[0];__input.down('{o}');step(.9);__input.up('{o}');step(.2);return [m.h,+m.hv.toFixed(2),game.brawl.free(m.x,m.y)]}})()"); off+=(q[0]==0 and q[1]<.05 and q[2])
                    if not(q[0]==0 and q[2]): fail.append(['DOWN',round(x/16,1),round(y/16,1),o,q])
            if n: ok(f'{area}: up on a {t}',good>=n*.85,f'{good} of {n} {fail[:5]}'); ok(f'{area}: and down from a {t}',off>=good*.9,f'{off} of {good}')
        if area=='xaravgi':
            # off the picture: on a bush, in the fight
            L=await g.E("spots93('bush')"); x,y,k,cx,cy=L[0]; await g.E(f"go93({x},{y});leap93('{k}')"); await g.E("game.r3d&&(game.r3d.zoom=0.55);0"); await g.shot('jump93_bush',6)
            # a wall still is a wall, the edge of a house too
            r=await g.E("""(()=>{const b=game.brawl,w=game.world;let n=0,bad=0;for(let y=3;y<w.h-3&&n<30;y++)for(let x=3;x<w.w-3&&n<30;x++){const k=y*w.w+x;if(w.full[k]&&!(w.perch[k]>0&&w.perch[k]<2.4)&&!w.full[k+w.w]&&b.room(x*16+8,y*16+16+9+4.5)){n++;go93(x*16+8,y*16+16+9+4.5);leap93('up');const m=b.bodies[0];if(m.y-4.5<y*16+16)bad++}}return [n,bad]})()"""); ok('nobody jumps through a wall',r[0]>5 and r[1]==0,r)
        # a parked car
        r=await g.E("""(()=>{const b=game.brawl,V=game.world.vehicles.filter(v=>v.kind==='car'&&Math.abs(v.speed)<1);const o=[];for(const v of V.slice(0,8)){for(const [dx,dy,k] of [[0,1,'down'],[0,-1,'up'],[1,0,'right'],[-1,0,'left']]){let d=0;for(d=4;d<22;d++)if(b.room(v.x-dx*d,v.y-dy*d+4.5)&&b.free(v.x-dx*d,v.y-dy*d+4.5))break;if(d>20)continue;go93(v.x-dx*d,v.y-dy*d+4.5);o.push([k,leap93(k)[0]]);break}}return o})()""")
        if r: ok(f'{area}: up on a car',sum(h[1]>1 for h in r)>=len(r)*.8,r)
        L=await g.E("spots93('bush')")
        if L: x,y,k,cx,cy=L[0]; await g.E(f"go93({x},{y});leap93('{k}')")
        await g.E("for(const o of game.brawl.bodies)if(o.side==='foe'){o.f.hp=0;o.state='down';o.t=9};0")
        for i in range(60):
            await g.E("(async()=>{step(.1);await W8()})()")
            if await g.E("game.scene==='world'"): break
        r=await g.E("[game.scene,game.player.z]"); ok(f'{area}: the fight ends with him on the bush, and he stays there',r[0]=='world' and r[1]>.5,r)
        await g.E("quiet(20)")
    # the other one comes up too, or at least gets at him
    if 'ai' in part:
        await g.go('xaravgi',20,20,15); await g.E("brawl93(1,true)"); L=await g.E("spots93('bush')"); hits=ups=0
        for x,y,k,cx,cy in L[:6]:
            await g.E(f"go93({x},{y});leap93('{k}')"); r=await g.E("""(async()=>{const b=game.brawl;if(!b)return 'over';const m=b.bodies[0],f=b.bodies.find(q=>q.side==='foe'&&!q.gone);if(!f)return null;f.ctl='ai';f.inv=0;b.home={x:m.x,y:m.y};f.x=m.x+30;f.y=m.y;if(!b.free(f.x,f.y)){const q=b.nearestFree(f.x,f.y);f.x=q.x;f.y=q.y}f.f.hp=f.max;let hit=0,up=0;for(let i=0;i<240;i++){const h=m.f.hp=m.max;m.inv=0;f.f.hp=f.max;step(1/30);if(m.f.hp<h)hit++;if(f.h>.2)up++;if(hit)break;if(i%40==0)await W8()}return [hit,up]})()""")
            print(r)
            if isinstance(r,list): hits+=r[0]>0; ups+=r[1]>0
        ok('up there you are not safe',hits>=min(len(L),6)*.8,[hits,ups,min(len(L),6)])
    print('BAD:' if bad else 'ALL OK',bad)
run(f)
