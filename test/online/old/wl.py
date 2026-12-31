from mt_h import *
src=open('/home/claude/vis4.py').read(); a=src.index('    await g.E("""window.MASK'); b=src.index("    allb={}")
code=src[a:b]
async def f(g):
    await setup(g)
    ns={}
    exec("async def q(g):\n"+code,globals(),ns); await ns['q'](g)
    for m in ['xaravgi','avenue','lantern','petarSt','paliatzi','kritisSt','overlook']:
        await g.E(f"game.loadMap('{m}',5,5,'down');0"); await g.shot('zz',1,False)
        P(m+'\n'+await g.E("""(()=>{const w=game.world,{m,W}=MASK();return w.def.blds.map(b=>{const y0=(b.y+b.h)*16,r=[];if(b.y+b.h>=w.h)return '';for(let i=0;i<b.w;i++){let mx=0;for(let e=1;e<15;e++)for(let d=0;d<14;d++){if(m[(y0+d)*W+(b.x+i)*16+e]&&d<=mx+2)mx=Math.max(mx,d+1)}const obj=w.shapeAt[(b.y+b.h)*w.w+b.x+i].length||w.decor.some(q=>Math.abs(q.x-(b.x+i)*16-8)<9&&q.y>y0&&q.y<y0+14);r.push(mx+(obj?'*':''))}return '  '+(b.kind||'')+' '+(b.id||'')+' '+(b.sign||b.name||'')+' x'+b.x+' w'+b.w+' h'+b.h+' aw '+(b.awning||b.aw||'')+' '+JSON.stringify(Object.keys(b)).slice(0,120)+' : '+r.join(' ')}).filter(Boolean).join('\\n')})()"""))
run(f)
