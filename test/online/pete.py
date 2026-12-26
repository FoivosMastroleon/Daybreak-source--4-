from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
src=open('/home/claude/sbot.py').read(); J=src[src.index('J="""')+5:src.index(';0"""')]+';0'
async def f(g):
    await g.go('home',1,5,10,js=C); await g.E("(s)=>{game.resume(s)}",json.load(open('/home/claude/sbot_save.json'))); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    for i in range(4):
        r=await g.E("sbot(10)"); print(r,await g.E("[game.save.map,game.player.x,game.player.y,game.player.z,game.scene,game.busy,JSON.stringify(game.guideTile()),JSON.stringify(game.__lastTarget),game.save.time%1440|0].join(' | ')"))
    for i in range(12): print(await g.E("(async()=>{const r=await sbot(.6);const p=game.player,h=game.guideTile();return [p.x,p.y,(p.px/16).toFixed(2),(p.py/16).toFixed(2),p.dir,h&&game.pathStep(p.x,p.y,h.x,h.y,p),JSON.stringify(h),!!game.drugT?.lsd,JSON.stringify(game.drugT),game.shape||'',game.slow||''].join(' ')})()"))
    print(await g.E("(()=>{const w=game.world,p=game.player,o=[];for(let y=p.y-5;y<p.y+6;y++){let s='';for(let x=p.x-9;x<p.x+9;x++)s+=x===p.x&&y===p.y?'P':w.ents.some(e=>!e.hidden&&e.x===x&&e.y===y)?'e':w.solid[y*w.w+x]?'#':'.';o.push(s)}return o.join('\\n')})()"))
    print(await g.E("""(()=>{const w=game.world,p=game.player,o=[];for(let y=p.py-20;y<p.py+60;y+=4){let s=String(y|0).padStart(4)+' ';for(let x=p.px-60;x<p.px+60;x+=4)s+=Math.abs(x-p.px)<2&&Math.abs(y-p.py)<2?'P':w.hits(x,y,undefined,false)?'#':w.hits(x,y)?'e':'.';o.push(s)}return o.join('\\n')})()"""))
    await g.shot('pete',4)
run(f)
