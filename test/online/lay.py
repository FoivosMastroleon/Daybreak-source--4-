from bt import *
async def f(g):
    print(await g.E("""(()=>{const o=[];const pl=game.mapView?0:0;const L=window.__layout?__layout(game.maps):null;for(const [id,m] of Object.entries(game.maps)){if(m.indoor)continue;o.push(id+' "'+m.name+'" '+m.w+'x'+m.h+' roads '+m.roads.map(r=>r.dir+':'+r.x+','+r.y+','+r.w+','+r.h).join(' ; ')+'\\n     warps '+m.warps.filter(w=>!game.maps[w.to]||!game.maps[w.to].indoor).map(w=>w.x+','+w.y+w.dir[0]+'>'+w.to+'@'+w.tx+','+w.ty).join(' ')+'\\n     barr '+JSON.stringify(m.barricades||[]).slice(0,300)+' exits '+JSON.stringify((m.exits||[]).map(e=>[e.name,e.side,e.x0,e.y0,e.x1,e.y1])))}return o.join('\\n')})()"""))
    print(await g.E("JSON.stringify((window.__layout?__layout(game.maps):'none'))"))
    for m in ['xaravgi']:
        print(await g.E("(m)=>game.maps[m].ground.map((r,y)=>String(y).padStart(2)+' '+r.join('')).join('\\n')",m))
        print(await g.E("(m)=>JSON.stringify(game.maps[m].blds.map(b=>[b.id||b.kind,b.x,b.y,b.w,b.h,b.door,b.sign&&(b.sign.text||b.sign)]))",m)); print(await g.E("(m)=>JSON.stringify(game.maps[m].objs.map(o=>o.t+o.x+','+o.y))",m))
run(f)
