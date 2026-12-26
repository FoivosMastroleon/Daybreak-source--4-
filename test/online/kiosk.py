from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    for hr in (5,7,13,21):
        await g.go('xaravgi',15,16,hr); await g.E("fr(3)")
        print(hr, await g.E("(()=>{const e=game.world.ents.filter(e=>e.id==='kioskman');return e.map(e=>[e.x,e.y,e.hidden,e.away,e.walk?'walk':'',e.busy,(e.px/16).toFixed(1),(e.py/16).toFixed(1),e.home&&e.home.x+','+e.home.y].join(':')).join(' | ')+' target '+JSON.stringify(game.guideTile&&game.guideTile())})()"))
    await g.E("game.set('o2Start');game.set('obj','Get the health inspector\\'s notebook from Honey Bob at the kiosk.');0")
    print(await g.E("JSON.stringify(game.__lastTarget)+' '+JSON.stringify(game.guideTile())"))
run(f)
