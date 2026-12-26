from mt_h import *
async def f(g):
    await setup(g); await g.go('lantern',24,14 if False else 12,14); P(await g.E("near('soles')")); await g.E("tap('a',.05);0"); await g.E("quiet(6)"); P(await g.E("TT()+' '+T.splice(0).join(' / ').slice(0,300)"))
    await g.go('xaravgi',22,20,14); await g.E("step(20);0"); P(await g.E("game.world.traffic.cars().length"))
run(f)
