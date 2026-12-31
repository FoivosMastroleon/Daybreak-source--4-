from bt import *
async def f(g):
    for m in ['kormazSt','petarSt','paliatzi','kritisSt','avenue','panorama']:
        print(await g.E("(m)=>game.maps[m].ground.map((r,y)=>String(y).padStart(2)+' '+r.join('')).join('\\n')",m))
        print(await g.E("(m)=>JSON.stringify(game.maps[m].blds.map(b=>[b.id||b.kind,b.x,b.y,b.w,b.h,b.door,b.sign&&(b.sign.text||b.sign)]))",m)); print(await g.E("(m)=>JSON.stringify(game.maps[m].objs.map(o=>o.t+o.x+','+o.y))",m))
run(f)
