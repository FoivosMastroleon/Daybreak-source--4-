from mt_h import *
async def f(g):
    await setup(g)
    await g.go('canal',9,8,14); await g.E("game.save.money=999;game.save.party[0].gear={outfit:'hoodie'};0"); await g.E("st(1)"); P(await g.E("near('tess')")); await g.E("tap('a',.05);0"); 
    for _ in range(40):
        if await g.E("!!game.ui.choice"): break
        await g.E("(async()=>{await st(.2);tap('a',.04);})()")
    await g.E("tap('down',.05);0"); await g.shot('sh1',3,True); await g.E("tap('down',.05);0"); await g.shot('sh2',3,True)
    await g.E("(async()=>{tap('a',.05);await st(1.2);tap('a',.05);await st(.5);tap('a',.05);await st(.6);})()"); P(await g.E("JSON.stringify(game.save.party[0].gear)+' '+game.save.money+' '+(game.ui.choice&&game.ui.choice.opts.join('|'))+' '+(game.ui.say&&game.ui.say.text)")); await g.E("(async()=>{for(let i=0;i<12&&game.busy;i++){tap('b',.05);await st(.4)}})()")
    await g.E("game.save.party[0].gear={outfit:'leather',shoes:'boots'};game.save.gearBag={};for(const k of Object.keys(GEAR))game.save.gearBag[k]=1;0") if await g.E("typeof GEAR!=='undefined'") else await g.E("(()=>{for(const c of 'WARDROBE')dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+c}));game.save.party[0].gear={outfit:'leather',shoes:'boots'};return 0})()")
    await g.E("st(1)"); P(await g.E("Object.keys(game.save.gearBag).length")); await g.E("void game.runScript(()=>game.openInventory());0"); await g.E("st(.3)"); await g.E("tap('x',.05);0"); await g.E("(async()=>{for(let i=0;i<6;i++){tap('right',.05);await st(.05)}})()"); await g.shot('iv1',3,True); await g.E("(async()=>{for(let i=0;i<3;i++){tap('down',.05);await st(.05)}})()"); await g.shot('iv2',3,True)
    P(await g.E("(()=>{const o=[];return o.join()})()"))
run(f)
