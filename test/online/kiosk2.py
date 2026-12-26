from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',16,18,5)
    await g.E("game.save.time=Math.floor(game.save.time/1440)*1440+5*60+50;0")
    for i in range(8):
        await g.E("fr(10)")
        print(await g.E("(()=>{const e=game.world.ents.find(e=>e.id==='kioskman');return (game.save.time%1440/60).toFixed(2)+'h '+(e?[e.x,e.y,e.hidden,e.away,e.walk?'walk '+e.walk.tries:'',(e.px/16).toFixed(1),(e.py/16).toFixed(1)].join(':'):'none')+' me '+game.player.x+','+game.player.y})()"))
run(f)
