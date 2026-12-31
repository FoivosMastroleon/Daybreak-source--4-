from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',25,20,13)
    await g.E("(async()=>{at(25,20,'right');game.player.faceA=0;game.player.faceDir='right';await fr(.3);const a=game.findAct();a&&a.run();await fr(.3);at(25,23,'down');await fr(.5);0})()")
    print(await g.E("!!game.player.heldChair"))
    await g.E("game.r3d&&(game.r3d.zoom=0.55);0")
    await g.shot('carry2',10)
    await g.E("(async()=>{__tipNear=0;const w=game.world;for(const c of w.loose)if(!c.held){c.tip=1;c.tipA=Math.random()*6}await fr(.5);0})()")
    await g.E("(async()=>{at(29,21,'up');await fr(.3);0})()"); await g.shot('tipped',10)
run(f)
