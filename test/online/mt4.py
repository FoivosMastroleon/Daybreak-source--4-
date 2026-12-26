from mt_h import *
async def f(g):
    await setup(g)
    await g.E("for(const k of ['ch2Start','yogaGo','yogaDone','dwMet'])game.set(k);game.set('job_dwarfs','active');game.set('trip',{kind:'dwarfs',ret:{map:'mountain',x:27,y:30,dir:'down'},left:-1,got:0,need:0,mission:true});game.loadMap('dwarfs',26,11,'up');0"); await g.E("st(1)")
    for x,y in [(26,11),(7,23),(38,26),(34,10)]:
        P(await g.E("""async([x,y])=>{const o=[];at(x,y,'up');if(x!==26)game.flameT=20;await st(.1);const w=game.world;o.push(x+','+y+' blocked '+w.blocked(x,y,game.player)+' tile '+w.tile(x,y)+' obj '+(w.def.objs.filter(q=>q.t==='brazier').map(q=>q.x+','+q.y).join(' ')));tap('a',.05);await st(.3);o.push('flame '+game.flameT+' say '+(game.ui.say&&game.ui.say.text)+' scene '+game.scene+' pos '+game.player.x+','+game.player.y+' busy '+game.busy+' '+TT());await quiet(20);return o.join('; ')}""",[x,y]))
run(f)
