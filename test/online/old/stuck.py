from mt_h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
src=open('/home/claude/sbot.py').read(); J=src[src.index('J="""')+5:src.index(';0"""')]+';0'
async def f(g):
    await setup(g); await g.E("(s)=>{game.resume(s)}",json.load(open('/home/claude/sbot_save.json'))); await g.E("step(1);0"); await g.E(C+"0"); await g.E(J)
    for i in range(6):
        r=await g.E("sbot(5)"); print(r, await g.E("[game.save.map,game.player.x,game.player.y,game.player.dir,JSON.stringify(game.guideTile()),JSON.stringify(game.__lastTarget),game.save.time%1440|0,game.busy,!!game.ui.say,game.ui.say&&game.ui.say.text&&game.ui.say.text.slice(0,60),(game.findAct()||{}).verb].join(' | ')"))
    print(await g.E("(()=>{const e=game.world.ents.find(e=>e.id==='kioskman');return e?[e.x,e.y,e.hidden,e.away,e.busy,e.dir,JSON.stringify(e.def&&e.def.script)].join(':'):'none'})()"))
    print(await g.E("log.slice(-5).join(' || ')"))
run(f)
