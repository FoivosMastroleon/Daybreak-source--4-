from bt import *
async def f(g):
    await g.go('forest',24,9,12); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    await g.E("(s)=>{game.resume(s)}", json.load(open('/home/claude/sbot_save.json'))); await g.E("step(1);0")
    print(await g.E("JSON.stringify([game.hour,game.player.x,game.player.y,game.guideTile(),game.world.ents.filter(e=>e.id==='thymios').map(e=>[e.x,e.y,e.hidden,e.away,!!e.seat]),game.world.def.objs.filter(o=>Math.abs(o.x-23)<4&&Math.abs(o.y-7)<4).map(o=>[o.t,o.x,o.y])])"))
    await g.E("game.set('obj','x');0"); await g.shot('q_hank',2)
    for d in ['up','down','left','right']:
        await g.E(f"game.player.dir='{d}';game.player.faceDir='{d}';game.player.faceA=({{up:-1.57,down:1.57,left:3.14,right:0}})['{d}'];tap('a',.05);step(.3);0"); print(d, await g.E("game.ui.choice?game.ui.choice.opts.join('/'):(game.ui.say?game.ui.say.text:'-')")); await g.E("game.ui.choice=game.ui.say=null;game.busy=false;0")
run(f)
