from mt_h import *
async def f(g):
    await setup(g); await g.go('xaravgi',22,20,13)
    P(await g.E("""(async()=>{const o=[];const ty=async()=>{for(const c of 'GLOBE')dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+c}));await st(1);await quiet(30)};await ty();o.push(game.save.map);if(game.save.map!=='moon'){await ty();o.push(game.save.map);await ty();o.push(game.save.map)}
      const p=game.player;at(22,13,'up');for(let k=0;k<6&&p.y>8;k++){__input.down('up');step(.12,1/60);tap('jump',.02);__input.up('up');step(1.3,1/60)}o.push('at '+p.x+','+p.y);for(let k=0;k<20&&(game.findAct()||{}).verb!=='Talk';k++){__input.down('up');step(.1,1/60);__input.up('up')}o.push('hint '+(game.findAct()||{}).verb);T.splice(0);tap('a',.05);await st(.3);await quiet(20);o.push(T.splice(0).join(' / ').slice(0,300));return o.join('\\n')})()"""))
run(f)
