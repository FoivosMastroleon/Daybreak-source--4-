import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const o = []; for (const id in game.maps) { const m = game.maps[id]; if (m.indoor) continue; game.loadMap(id, 5, 5, 'down'); const w = game.world; o.push(id + ' ' + w.w + 'x' + w.h + ' roads ' + m.roads.map(r => [r.dir, r.x, r.y, r.w, r.h].join(',')).join(' | ') + '\\n   cars ' + w.cars.map(c => [c.dir, (c.x/16).toFixed(1), (c.y/16).toFixed(1), Math.round(c.speed), c.police ? 'POL' : ''].join(',')).join(' | ') + '\\n   veh ' + w.vehicles.length); } return o.join('\\n'); })()"""))
run(f, gfx='cur')
