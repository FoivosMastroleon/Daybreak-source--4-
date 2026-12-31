# is everything you can bump into exactly where it was? prints one number per map
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0")
    for m in json.loads(await E("JSON.stringify(Object.keys(game.maps))")):
        await g.go(m,5,5,13); await E("(()=>{game.lastTime=performance.now()-33;game.frame(performance.now())})()")
        P(m+' '+await E("""(()=>{const w=game.world,H=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};const r=v=>Math.round(v*100)/100;return [H([...w.solid].join('')),H([...(w.full||[])].join('')),H([...w.perch].map(r).join()),H((w.decor||[]).map(d=>[r(d.x),r(d.y),r(d.r)].join()).join(';')),H(JSON.stringify(w.shapeAt.map(l=>l.map(s=>[r(s.x0),r(s.y0),r(s.x1),r(s.y1),s.t,s.tall])))),H(JSON.stringify(w.def.objs.map(o=>[o.t,o.x,o.y]))),(w.decor||[]).length].join(' ')})()"""))
import json
run(f)
