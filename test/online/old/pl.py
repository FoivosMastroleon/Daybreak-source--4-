import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const o=[]; for (const [m,d] of Object.entries(game.maps)) { o.push('== '+m+' benches '+d.objs.filter(q=>q.t==='bench').map(q=>q.x+','+q.y)+' | warps '+d.warps.map(w=>w.x+','+w.y+'>'+w.to)); } for (const m of ['xaravgi','avenue','panorama','paliatzi','kritisSt','petarSt','kormazSt','cafe','restaurant','clubhouse','themap','netcafe','market','gyros']) { game.loadMap(m, 1, 1, 'down'); const w = game.world; o.push('## '+m); for (let y=0;y<w.h;y++) { let s=''; for (let x=0;x<w.w;x++) s += w.warpTiles.has(x+','+y)?'>':w.solid[y*w.w+x]?'#':w.tile(x,y)==='r'?'=':w.crossTiles.has(x+','+y)?'x':'.'; o.push(String(y).padStart(2)+' '+s); } } return o.join('\\n'); })()"""))
run(f)
