# running jumps onto benches, tables, bins and cars; then walking off: never inside a wall, never floating
from mt_h import *
CHK="""(()=>{const p=game.player,W=__walk,fx=p.px+8,fy=p.py+8.5,t=W.topAt(game.world,fx,fy),z=p.z||0,b=W.inside(game,fx,fy);return {busy:!!(game.climb||p.sitK>0||(window.__seat&&__seat.st!=='off')||p.jumpT>0),z:+z.toFixed(2),top:+t.toFixed(2),inWall:z<=2.5&&!!(b&1),inShape:z===0&&!!(b&2),x:Math.round(p.px),y:Math.round(p.py),mv:p.moving}})()"""
async def f(g):
    await setup(g)
    out=[]
    for m in ['xaravgi','panorama','avenue','petarSt','paliatzi']:
        await g.go(m,10,10,15)
        L=json.loads(await g.E("JSON.stringify(game.world.def.objs.filter(o=>/^(bench|cafetable|terrace|bin|dumpster|table|crates|barrier|hedge)$/.test(o.t)).slice(0,7).map(o=>[o.t,o.x,o.y]))"))
        for t,x,y in L:
            for d,(sx,sy) in {'up':(0,3),'down':(0,-3),'left':(3,0),'right':(-3,0)}.items():
                for run,when in ((1,6),(1,12),(0,8)):
                    r=await g.E(f"""(async()=>{{const w=game.world;const X={x}+{sx},Y={y}+{sy};if(w.blocked(X,Y,game.player)||__walk.inside(game,X*16+8,Y*16+8.5))return null;at(X,Y,'{d}');game.busy=false;step(1/30);
                      {"__input.down('b');" if run else ""}__input.down('{d}');for(let i=0;i<{when};i++)step(1/30);__input.down('jump');step(1/30);__input.up('jump');
                      for(let i=0;i<40;i++){{step(1/30)}}__input.up('{d}');__input.up('b');for(let i=0;i<30&&game.player.moving;i++)step(1/30);step(1/30);const a={CHK};
                      // now walk on the same way for a second, then back, then sideways
                      const seq=['{d}',({{up:'down',down:'up',left:'right',right:'left'}})['{d}'],'left','up'];const bad=[];
                      for(const k of seq){{__input.down(k);for(let i=0;i<22;i++){{step(1/30);const c={CHK};if(c.inWall)bad.push('wall '+k);if(c.z>0&&!c.mv&&!c.busy&&Math.abs(c.z-c.top)>0.31)bad.push('float '+c.z+'/'+c.top+' '+k)}}__input.up(k);for(let i=0;i<20&&game.player.moving;i++)step(1/30)}}
                      return JSON.stringify([a,[...new Set(bad)].slice(0,3),{CHK}])}})()""")
                    if r is None: continue
                    a,bad,c=json.loads(r)
                    flag=bad or a['inWall'] or (a['z']>0 and not a['busy'] and abs(a['z']-a['top'])>0.31) or c['inWall'] or c['inShape']
                    if flag: out.append((m,t,x,y,d,run,when,a,bad,c)); print('BAD',m,t,x,y,d,'run' if run else 'walk',when,a,bad,c)
        print(m,'done',len(out))
    print('ALL OK' if not out else f'FAILED {len(out)}')
run(f)
