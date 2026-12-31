from mt_h import *
async def f(g):
    await setup(g)
    P(await g.E("""(async()=>{const o=[];for(const id of Object.keys(game.maps)){const m=game.maps[id];if(!(m.carLanes||[]).length)continue;game.loadMap(id,m.spawn?.x||5,m.spawn?.y||5,'down');const w=game.world;w.traffic.build();o.push(id+' '+w.w+'x'+w.h+' cars '+w.cars.length+' lanes '+w.traffic.lanes.map(l=>l.dir[0]+l.lane/16).join(' ')+'\\n   J '+w.traffic.junctions.map(j=>{const r=j.rect;return [r.x/16,r.y/16,r.w/16,r.h/16].join(',')}).join(' | ')+'\\n   roads '+(m.roads||[]).map(r=>r.dir+r.x+','+r.y+','+r.w+','+r.h).join(' | ')+'\\n   cross '+m.crossings.map(r=>r.x+','+r.y+','+r.w+','+r.h).join(' | '))}return o.join('\\n')})()"""))
run(f)
