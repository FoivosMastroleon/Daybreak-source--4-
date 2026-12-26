from mt_h import *
async def f(g):
    await setup(g); await g.go('xaravgi',17,22,16)
    await g.E("game.r3d.avatar=()=>null;0")
    for i in (4,3,0):
        P(await g.E(f"(async()=>{{at(17,22,'down');__emo.play(game,{{...__emo.EMOTES[0][{i}],face:'cam',at:99}});const o=[];for(let q=0;q<8;q++){{step(.033);game.lastTime=performance.now()-33;game.frame(performance.now());await W8();const p=game.player.emote;o.push(p?p.id+' '+p.t.toFixed(2):'null')}}return o.join()}})()"))
    await g.shot('clap0',6); await g.E("at(17,22,'down');__emo.play(game,{...__emo.EMOTES[0][4],face:'cam',at:99});0"); await g.shot('clap1',14)
run(f)
