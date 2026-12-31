from bt import *
async def f(g):
    await boot(g)
    await g.E("""window.TT=()=>{const r=game.ui.toasts.map(t=>t.text||t.msg||t.s||Object.values(t).find(v=>typeof v==='string'));game.ui.toasts=[];return r.join(' | ')};window.st=async(s)=>{for(let t=0;t<s;t+=.1){step(.1);await W8()}};
      window.at=(x,y,d)=>{const p=game.player;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.dir=d;p.faceA=undefined;p.moving=false;p.z=p.zFrom=0};window.ent=id=>game.world.ents.find(e=>e.id===id);
      window.near=(id)=>{const e=ent(id);if(!e)return 'no '+id;for(const [dx,dy,d] of [[0,1,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']])if(!game.world.blocked(e.x+dx,e.y+dy,game.player)){at(e.x+dx,e.y+dy,d);return id+' '+e.x+','+e.y+' hid '+e.hidden}return 'no spot'};
      window.jt=()=>{const t=__HOOKS.jobTarget(game);return 'JOB '+__HOOKS.jobLine(game)+' -> '+JSON.stringify(t)+' giver '+__HOOKS.giverIds(game).includes('juniper')+' '+TT()};
      window.bal=async()=>{let n=0;while(n++<900){step(1/30);await W8();if(!__mt.B.on){if(n>3)return 'done '+n}else{const w=__mt.B.x+__mt.B.v*.35;__input.up('left');__input.up('right');if(w>.06)__input.down('left');else if(w<-.06)__input.down('right')}}return 'TIMEOUT k '+__mt.B.k};0""")
    P=lambda s: print(s, flush=True)
    async def log(t): P('== '+t); P('\n'.join('   '+x for x in await g.E("T.splice(0)"))); P('  '+await g.E("jt()"))
    await g.E("game.set('ch2Start');game.set('obj','');game.save.time=3*1440+8*60;game.loadMap('panorama',30,18,'down');0"); await g.E("st(1.5)"); P(await g.E("near('juniper')")); await g.shot('q_park',8,True)
    await g.E("pickI=0;tap('a',.05);0"); P(await g.E("quiet(80)")); await log('met in park')
    await g.E("game.save.time=3*1440+13*60;game.loadMap('mountain',27,26,'up');0"); await g.E("st(1)"); P(await g.E("near('juniper')")); await g.E("tap('a',.05);0"); P(await g.E("quiet(80)")); await log('treehouse')
    for i,(x,y) in enumerate([(8,31),(46,28),(43,8)]):
        await g.E(f"at({x},{y+1},'up');step(.2);0")
        if i==2: P(await g.E("(async()=>{at(41,11,'up');await st(.5);return game.scene+' '+game.busy})()")); await g.E("quiet(60)"); P(await g.E("'beatZen '+game.flag('beatZen')")); await g.E("at(43,9,'up');step(.2);game.save.party[0].hp=80;0")
        await g.E("tap('a',.05);0"); 
        # ask then balance
        for _ in range(60):
            if await g.E("__mt.B.on"): break
            await g.E("""(async()=>{if(game.ui.choice){game.ui.choice.idx=0;tap('a',.04)}else if(game.ui.say)tap('a',.04);await st(.1)})()""")
        if i==1: await g.E("st(.6)"); await g.shot('q_pose',4,True)
        P(await g.E("bal()")); P(await g.E("quiet(60)")); await log(f'stone {i+1} job '+str(await g.E("__mt.suns(game)")))
    P(await g.E("near('juniper')")); await g.E("tap('a',.05);0"); P(await g.E("quiet(120)")); await log('tea'); P(await g.E("JSON.stringify(game.flag('forms'))+' form '+(game.form&&game.form.id)+' yogaDone '+game.flag('yogaDone')"))
    # pick caps
    await g.E("__forms.formOff(game);at(20,16,'up');step(.2);tap('a',.05);0"); await g.E("quiet(20)"); await g.E("at(22,15,'up');step(.2);tap('a',.05);0"); await g.E("quiet(20)"); P('caps '+str(await g.E("game.save.bag.kingcap")))
    await g.E("at(26,20,'up');step(.2);tap('a',.05);0"); P(await g.E("quiet(30)")); P('in '+await g.E("game.save.map")); await g.E("__input.down('down');0"); await g.E("st(1.2)"); await g.E("__input.up('down');0"); await g.E("quiet(20)"); P('out '+await g.E("game.save.map+' '+game.player.x+','+game.player.y"))
    # island
    await g.E("void game.runScript(async()=>{const ok=await game.useItem('kingcap');if(ok)game.save.bag.kingcap--});0"); P(await g.E("quiet(60)")); await log('ate'); P(await g.E("game.save.map+' '+JSON.stringify(game.flag('trip'))+' caps '+game.save.bag.kingcap"))
    P(await g.E("near('brannigan')")); await g.E("tap('a',.05);0"); P(await g.E("quiet(120)")); await log('brannigan')
    for i,(b,x,y) in enumerate([('b1',7,23),('b2',38,26),('b3',34,10)]):
        await g.E("at(26,11,'up');step(.1);tap('a',.05);0"); await g.E("quiet(10)"); fl=await g.E("game.flameT")
        await g.E(f"at({x},{y},'up');0"); await g.E("st(.4)"); await g.E("quiet(60)"); await g.E(f"at({x},{y},'up');step(.2);game.flameT=20;game.save.party[0].hp=80;tap('a',.05);0"); await g.E("quiet(60)"); 
        if not await g.E(f"game.flag('dw_{b}')"): await g.E(f"at({x},{y},'up');step(.2);game.flameT=20;tap('a',.05);0"); await g.E("quiet(60)")
        P(f"{b} flame {fl} lit {await g.E('__mt.lit(game)')} gob {await g.E('[game.flag(`beatGob1`),game.flag(`beatGob2`)].join()')}")
    await log('fires'); P(await g.E("near('brannigan')")); await g.E("game.save.party[0].hp=90;tap('a',.05);0"); P(await g.E("quiet(150)")); await log('grubb'); P(await g.E("JSON.stringify(game.flag('forms'))+' bag '+JSON.stringify(game.save.bag)+' done '+game.flag('dwarfDone')+' '+JSON.stringify(game.flag('trip'))+' map '+game.save.map+' job '+game.flag('job_dwarfs')"))
run(f)
