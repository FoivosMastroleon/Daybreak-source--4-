from h import *
async def f(g):
    print(await g.E("""(()=>{const L=[];for(const id in game.maps){for(const o of game.maps[id].objs)if(o.t==='bench')L.push(id+'@'+o.x+','+o.y+(o.v!==undefined?' v'+o.v:'')+(o.c?' c'+o.c:'')+(o.w?' w'+o.w:'')+(o.d?' d'+o.d:'')+(o.dir?' dir'+o.dir:''))}return L.join(' | ')})()"""))
run(f)
