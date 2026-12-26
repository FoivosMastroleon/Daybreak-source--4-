from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',15,12,9); await g.E("fr(3)"); await g.E("game.r3d&&(game.r3d.zoom=0.4);0"); await g.shot('npcsit',6)
run(f)
