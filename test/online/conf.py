import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const out = {}; for (const [id, m] of Object.entries(game.maps)) { if (m.indoor) continue; const r = []; for (const b of m.blds) { const fy = b.y + b.h; for (const o of m.objs) { const z = objSize(o); const near = o.y <= fy + (/(tree|orange|cypress|pine|busstop)/.test(o.t) ? 1 : 0) && o.y + z.h > fy && o.x < b.x + b.w && o.x + z.w > b.x; if (near && !/railing|ladder|barrier/.test(o.t)) r.push(b.kind + (b.sign ? '*' : '') + ':' + o.t + '@' + o.x + ',' + o.y); } } const c = {}; r.forEach(q => { const k = q.split('@')[0]; (c[k] = c[k] || []).push(q.split('@')[1]); }); out[id] = c; } return JSON.stringify(out, null, 0); })()"""))
run(f)
