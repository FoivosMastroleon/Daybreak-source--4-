from mt_h import *
async def f(g):
    await setup(g)
    async def log(t): P('== '+t); P('\n'.join('   '+x[:200] for x in await g.E("T.splice(0)"))); P('  '+await g.E("jt()"))
    act=lambda x,y,d='up': g.E(f"(async()=>{{at({x},{y},'{d}');await st(.15);tap('a',.05);await st(.1);return 0}})()")
    await g.E("game.set('ch1Done');game.set('obj','');game.save.time=3*1440+13*60;game.loadMap('xaravgi',19,47,'left');game.refreshNpcs();0"); await g.E("st(.5)"); await g.E("quiet(60)"); await g.E("st(3)"); await g.E("quiet(60)"); await g.E("T.splice(0);0"); P(await g.E("near('wanda')")); await g.E("pickI=0;tap('a',.05);0"); await g.E("st(.4)"); P(await g.E("quiet(90)")); await log('wanda')
    P(await g.E("(()=>{for(const [dx,dy,d] of [[0,-1,'down'],[1,0,'left'],[-1,0,'right'],[0,1,'up']])if(!game.world.blocked(16+dx,48+dy,game.player)){at(16+dx,48+dy,d);return dx+','+dy}return 'BLOCKED'})()")); await g.E("st(.2)"); await g.E("tap('a',.05);0"); P(await g.E("quiet(20)")); P(await g.E("game.save.map+' '+game.player.x+','+game.player.y+' '+game.world.solid[game.player.y*game.world.w+game.player.x]")); await log('down')
    for v,x,y in [('v1',20,5),('v2',40,16),('v3',19,29)]:
        await g.E(f"game.save.party[0].hp=80;at({x},{y},'up');0"); await g.E("st(.6)"); await g.E("quiet(60)"); await act(x,y); await g.E("quiet(20)"); P(v+' '+str(await g.E("__sew.valves(game)")))
    await log('valves'); P(await g.E("(()=>{const w=game.world;return 'gate open '+[60,61,62,63,64].map(x=>w.solid[25*w.w+x]).join('')+' path '+(game.world.w)})()"))
    await g.E("at(62,24,'down');__input.down('down');0"); await g.E("st(2)"); await g.E("__input.up('down');0"); P('walked through: '+str(await g.E("game.player.x+','+game.player.y")))
    P(await g.E("near('mayor')")); await g.E("tap('a',.05);0"); 
    for _ in range(120):
        if await g.E("game.scene")=='brawl': break
        await g.E("(async()=>{if(game.ui.say)tap('a',.04);await st(.15)})()")
    await g.E("st(.8)"); await g.E("game.brawl&&(game.brawl.banner=0);0"); await g.shot('sw_fight',5,True); P(await g.E("quiet(120)")); await log('mayor'); P(await g.E("'beaten '+game.flag('mayorBeaten')+' map '+game.save.map"))
    # floaters and ducks
    P(await g.E("(async()=>{const o=[];for(const q of __sew.FL.concat(__sew.DUCKS)){at(q[0],q[1],'down');await st(.12);}o.push('ducks '+__sew.ducks(game));o.push(TT());o.push(JSON.stringify(game.save.bag));o.push('blocked spots '+__sew.FL.concat(__sew.DUCKS).filter(q=>game.world.solid[q[1]*game.world.w+q[0]]).join('|'));return o.join('\\n')})()"))
    await g.E("near('mayor');pickI=[1];tap('a',.05);0"); await g.E("quiet(40)"); await log('knight')
    await g.E("at(30,21,'up');0"); await g.E("pickI=0;0"); await act(30,21); await g.E("quiet(20)"); P('up: '+await g.E("game.save.map+' '+game.player.x+','+game.player.y")); P(await g.E("near('wanda')")); await g.E("tap('a',.05);0"); await g.E("quiet(60)"); await log('done'); P(await g.E("JSON.stringify(game.save.gearBag)+' '+game.flag('job_sewer')+' '+JSON.stringify(game.flag('activeJob'))"))
    for h in ['lantern','stadium','canal','harbor','avenue','rust']:
        P(h+' '+await g.E("""async(id)=>{const h=__sew.HOLES.find(q=>q.id===id);game.loadMap('sewers',h.sx,h.sy+(id==='avenue'?-1:1),'up');at(h.sx,h.sy+(id==='avenue'?-1:1),id==='avenue'?'down':'up');await st(.2);tap('a',.05);await quiet(20);const a=game.save.map+' '+game.player.x+','+game.player.y+' solid '+game.world.solid[game.player.y*game.world.w+game.player.x];const dx=h.x-game.player.x,dy=h.y-game.player.y;at(game.player.x,game.player.y,dx>0?'right':dx<0?'left':dy>0?'down':'up');await st(.2);tap('a',.05);await quiet(20);return a+' and back: '+game.save.map+' '+game.player.x+','+game.player.y+' solid '+game.world.solid[game.player.y*game.world.w+game.player.x]}""",h))
run(f)
