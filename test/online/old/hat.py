from mt_h import *
import sys
exec(open('sbot.py').read().split('async def f(g):')[0].split('J=')[0].replace('import sys; from h import *','')) if 0 else None
src=open('sbot.py').read(); J=src[src.index('J="""')+5:src.index(';0"""')+2]
async def f(g):
    await g.E("(s)=>{game.resume(s)}", json.load(open('/home/claude/sbot_save.json'))); await g.E("step(1);0"); await g.E("game.ui.say=game.ui.choice=null;game.busy=false;0"); await g.E("step(.3);0"); await g.E("game.ui.say=game.ui.choice=null;game.busy=false;0"); await g.E(J)
    await g.E("(()=>{let v=game.busy;window.BT=[];const rs=game.runScript.bind(game);game.runScript=(f,...a)=>{BT.push('RUN '+String(f).slice(0,260));return rs(f,...a)};Object.defineProperty(game,'busy',{get:()=>v,set:x=>{if(x!==v)BT.push(x+' '+(new Error().stack||'').split('\\n').slice(2,6).map(q=>q.trim().slice(0,60)).join('<'));v=x}})})()")
    for k in range(2):
        r=await g.E("sbot(8)"); P(r+' '+str(await g.E("[game.busy,game.ui.active,JSON.stringify(game.ui.choice&&game.ui.choice.opts),game.ui.say&&game.ui.say.text,game.fade,game.scene,!!game.watch,!!game.chase,(game.world.def.id),game.paused,!!game.climb,game.player.z,game.save.map,game.player.x,game.player.y,'lsd',game.drugT.lsd|0,JSON.stringify(game.__lastTarget),JSON.stringify(game.guideTile()),log.splice(0).join('/')].join(' | ')")))
    P('\n'.join(await g.E('BT')))
run(f)
