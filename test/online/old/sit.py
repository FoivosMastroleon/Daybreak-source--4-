from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('panorama',16,20,13); await g.E("game.addTamaloo&&game.addTamaloo();game.set('solo',false);game.placeFollower();0")
    await g.E("(async()=>{at(16,20,'up');await fr(.4);const a=game.findAct();window.V=a&&a.verb;a&&a.run();await fr(.4);game.ui.say&&(game.ui.say.chars=999);for(let k=0;k<3&&!game.ui.choice;k++){tap('a',.05);await fr(.3)}if(game.ui.choice){game.ui.choice.idx=1;tap('a',.05)}await fr(.1);0})()")
    print('verb',await g.E("V"))
    for i,t in enumerate((0.6,0.6,1.2,2.5)):
        await g.E(f"fr({t})"); print(await g.E("(()=>{const s=window.__seat;const p=game.player;return [s&&s.st,(p.px/16).toFixed(2),(p.py/16).toFixed(2),p.dir,(p.sitK||0).toFixed(2),p.faceA]+''})()"))
        await g.E("game.r3d&&(game.r3d.zoom=0.4);0"); await g.shot(f'sit{i}',4)
run(f)
