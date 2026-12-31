from mt_h import *
async def f(g):
    await setup(g)
    await g.E("for(const k of ['ch2Start','yogaGo','yogaDone','dwMet','dw_b1','dw_b2','dw_b3','dwTroll','metMap'])game.set(k);for(const k in __forms.FORMS)game.set('formTip_'+k);for(const k of ['wolf','cat','golem'])__forms.learn(game,k);game.set('obj','');Object.assign(game.save.bag,{kingcap:2,stariron:6,runestone:4,dwarfale:1});0")
    await g.E("game.set('trip',{kind:'dwarfs',ret:{map:'mountain',x:27,y:30,dir:'down'},left:-1,got:0,need:0,mission:true});game.loadMap('dwarfs',23,17,'up');game.save.time=3*1440+13*60;0"); await g.E("st(.5)")
    await g.E("near('brannigan');void game.runScript(()=>game.talk(ent('brannigan')));0"); await g.E("st(1.2)"); await g.shot('r_talk',8,True)
    await g.E("(async()=>{for(let i=0;i<400&&game.scene!=='brawl';i++){if(game.ui.say)tap('a',.04);await st(.1)}await st(1.5)})()"); await g.E("game.brawl.banner=0;0"); await g.shot('r_troll',8,True)
    await g.E("game.resume(JSON.parse(JSON.stringify(game.save)));0"); await g.E("game.busy=false;game.brawl=null;game.scene='world';game.set('trip',null);game.loadMap('mountain',9,32,'up');game.save.time=3*1440+13*60;0"); await g.E("st(.5)"); await g.E(C+"0")
    await g.E("game.set('yogaDone',false);game.set('sun_s1',false);at(8,32,'up');tap('a',.05);0")
    for _ in range(60):
        if await g.E("__mt.B.on"): break
        await g.E("(async()=>{if(game.ui.choice){game.ui.choice.idx=0;tap('a',.04)}else if(game.ui.say)tap('a',.04);await st(.1)})()")
    await g.E("st(1)"); await g.shot('r_tree',5,True)
    await g.E("bal()"); await g.E("st(1)"); await g.shot('r_wolf',5,True); await g.E("quiet(30)")
    await g.E("game.set('yogaDone');game.loadMap('mountain',22,22,'down');0"); await g.E("st(.3)"); await g.E("__forms.S.e=60;tap('form',.05);0"); await g.E("st(.4)"); await g.shot('r_menu',10,True); await g.E("tap('b',.05);0"); await g.E("st(.4)")
    await g.E("void game.runScript(()=>game.openInventory());0"); await g.E("st(.6)"); await g.shot('r_inv',2,True); await g.E("tap('b',.05);0"); await g.E("st(.5)")
    await g.E("void game.runScript(()=>game.openMap());0"); await g.E("st(1.2)"); await g.shot('r_map',2,True)
run(f)
