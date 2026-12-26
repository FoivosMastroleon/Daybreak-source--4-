import sys; sys.path.insert(0, '/home/claude'); from h import *
async def f(g):
    print(await g.E("""(() => { const o=[]; for (const [m,d] of Object.entries(game.maps)) { o.push('== '+m+' '+d.w+'x'+d.h+(d.indoor?' in':'')); for (const n of d.npcs) o.push('  '+[n.id,n.name||'',n.script||'',n.x+','+n.y,n.dir,'w'+(n.wander||0),n.roam?'ROAM':'',n.trainer?'T:'+JSON.stringify(n.trainer).slice(0,150):'','sh:'+(n.showIf||''),'hd:'+(n.hideIf||'')].join(' ')); } return o.join('\\n'); })()"""))
run(f)
