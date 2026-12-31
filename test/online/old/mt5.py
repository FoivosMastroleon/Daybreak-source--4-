from mt_h import *
async def f(g):
    await setup(g)
    async def log(t): P('== '+t); P('\n'.join('   '+x[:230] for x in await g.E("T.splice(0)"))); P('  '+await g.E("jt()"))
    act=lambda x,y,d='up': g.E(f"(async()=>{{at({x},{y},'{d}');await st(.15);tap('a',.05);await st(.1);return 0}})()")
    await g.E("for(const k of ['ch2Start','yogaGo','sun_s1','sun_s2'])game.set(k);game.set('job_yoga','active');game.set('activeJob','yoga');game.set('obj','');game.save.time=3*1440+13*60;game.loadMap('mountain',37,9,'right');game.refreshNpcs();0"); await g.E("st(.5)"); P(await g.E("(()=>{const e=ent('zenceo');return e.x+','+e.y+' hid '+e.hidden})()"))
    await g.E("at(38,10,'right');0"); await g.E("st(.6)"); P(await g.E("quiet(90)")); await log('zen'); P(await g.E("'beatZen '+game.flag('beatZen')+' wanted '+game.wanted"))
    await act(43,9); 
    for _ in range(60):
        if await g.E("__mt.B.on"): break
        await g.E("(async()=>{if(game.ui.choice){game.ui.choice.idx=0;tap('a',.04)}else if(game.ui.say)tap('a',.04);await st(.1)})()")
    P(await g.E("bal()")); P(await g.E("quiet(60)")); await log('stone 3')
    P(await g.E("near('juniper')")); await g.E("pickI=[0,1,1,0,1,0];tap('a',.05);0"); P(await g.E("quiet(120)")); await log('tea'); P(await g.E("JSON.stringify(game.flag('forms'))+' form '+(game.form&&game.form.id)+' yogaDone '+game.flag('yogaDone')+' toasts '+TT()"))
    await g.E("pickI=0;__forms.formOff(game);0")
    for x,y in [(20,16),(22,15),(20,19)]: await act(x,y); await g.E("quiet(20)")
    P('caps '+str(await g.E("game.save.bag.kingcap"))+' '+await g.E("TT()"))
    await act(26,20); P(await g.E("quiet(30)")); P('in '+await g.E("game.save.map+' '+game.player.x+','+game.player.y")); await g.E("__input.down('down');0"); await g.E("st(1.5)"); await g.E("__input.up('down');0"); await g.E("quiet(20)"); P('out '+await g.E("game.save.map+' '+game.player.x+','+game.player.y+' blocked '+game.world.blocked(game.player.x,game.player.y,game.player)"))
    await g.E("void game.runScript(async()=>{const ok=await game.useItem('kingcap');if(ok)game.save.bag.kingcap--});0"); P(await g.E("quiet(60)")); await log('ate'); P(await g.E("game.save.map+' '+JSON.stringify(game.flag('trip'))+' caps '+game.save.bag.kingcap"))
    P(await g.E("near('brannigan')")); await g.E("tap('a',.05);0"); P(await g.E("quiet(120)")); await log('brannigan')
    for i,(b,x,y) in enumerate([('b1',7,23),('b2',38,26),('b3',34,10)]):
        await act(26,11); await g.E("quiet(10)"); fl=await g.E("game.flameT")
        await act(x,y); await g.E("quiet(90)"); 
        if not await g.E(f"game.flag('dw_{b}')"): await g.E("game.flameT=20;0"); await act(x,y); await g.E("quiet(60)")
        P(f"{b} flame {fl} lit {await g.E('__mt.lit(game)')} gob {await g.E('[game.flag(`beatGob1`),game.flag(`beatGob2`)].join()')} {await g.E('game.save.map')}")
    await log('fires'); P(await g.E("near('brannigan')")); await g.E("pickI=[1,0];tap('a',.05);0"); P(await g.E("quiet(200)")); await log('grubb'); P(await g.E("JSON.stringify(game.flag('forms'))+' bag '+JSON.stringify(game.save.bag)+' done '+game.flag('dwarfDone')+' '+JSON.stringify(game.flag('trip'))+' map '+game.save.map+' job '+game.flag('job_dwarfs')"))
    await g.E("st(1)"); await g.shot('q_forge',6,True)
    # farm: hit three nodes, trade, learn, upgrade, ale
    P(await g.E("""(async()=>{const o=[];await enterFarm();return o.join()})()""") if False else await g.E("JSON.stringify(game.world.def.objs.filter(o=>o.t==='glassnode'&&!o.gone).map(o=>o.k+o.x+','+o.y))"))
    await g.E("game.save.bag.runestone=40;game.save.bag.stariron=30;0"); P(await g.E("near('hilda')")); await g.E("pickI=[0,0,0];tap('a',.05);0"); P(await g.E("quiet(60)")); await log('learn'); 
    await g.E("near('hilda');pickI=[1,0,0,4];tap('a',.05);0"); P(await g.E("quiet(60)")); await log('iron'); await g.E("near('hilda');pickI=[2];tap('a',.05);0"); P(await g.E("quiet(60)")); await log('spirit'); P(await g.E("JSON.stringify(game.save.party[0].gearLv)+' plus '+game.flag('formPlus')+' forms '+JSON.stringify(game.flag('forms'))+' bag '+JSON.stringify(game.save.bag)"))
    await g.E("game.flag('trip').left=.5;0"); P(await g.E("quiet(30)")); P(await g.E("game.save.map+' trip '+JSON.stringify(game.flag('trip'))+' '+TT()"))
    # second visit: farm
    await g.E("void game.runScript(async()=>{const ok=await game.useItem('kingcap');if(ok)game.save.bag.kingcap--});0"); P(await g.E("quiet(20)")); P(await g.E("""(async()=>{const o=[game.save.map+' '+JSON.stringify(game.flag('trip')).slice(0,120)];const ns=game.world.def.objs.filter(q=>q.t==='glassnode'&&!q.gone);o.push(ns.length+' nodes');for(const n of ns.slice(0,5)){for(const [dx,dy,d] of [[0,1,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']])if(!game.world.blocked(n.x+dx,n.y+dy,game.player)){at(n.x+dx,n.y+dy,d);break}for(let i=0;i<4&&!n.gone;i++){tap('a',.05);await st(.5)}o.push(n.k+' '+n.gone)}o.push(TT());return o.join('\\n')})()"""))
    # save & load as an animal
    P(await g.E("""(async()=>{await quiet(5);__forms.change(game,'wolf');await st(.3);const s=JSON.parse(JSON.stringify({...game.save,x:game.player.x,y:game.player.y,dir:'down'}));game.resume(s);await st(.5);return 'after load: map '+game.save.map+' form '+(game.form&&game.form.id)+' forms '+JSON.stringify(game.flag('forms'))})()"""))
run(f)
