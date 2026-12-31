from bt import *
async def f(g):
    await g.go('panorama',6,7,12); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    await g.E("(s)=>{game.resume(s)}", json.load(open('/home/claude/sbot_save.json'))); await g.E("step(.6);0")
    print(await g.E("JSON.stringify([game.maps.panorama.bus,game.player.x,game.player.y,game.guideTile(),game.__lastTarget,game.maps.panorama.objs.filter(o=>o.t==='busstop'),game.maps.panorama.warps.slice(0,6)])"))
    await g.E("game.set('obj','x');0"); await g.shot('q_bus',2,True)
    for d in ['up','down','left','right']:
        await g.E(f"game.player.dir='{d}';game.player.faceDir='{d}';game.player.faceA=({{up:-1.57,down:1.57,left:3.14,right:0}})['{d}'];tap('a',.05);step(.3);0"); print(d, await g.E("game.ui.choice?game.ui.choice.opts.join('/'):(game.ui.say?game.ui.say.text:'-')")); await g.E("game.ui.choice=game.ui.say=null;game.busy=false;0")
run(f)
