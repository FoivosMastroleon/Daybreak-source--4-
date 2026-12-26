import sys; from h import *
async def f(g):
    await g.go('sewers',62,33,13,js="game.busy=false;game.set('metMayor',false);")
    await g.E("window.W8=()=>new Promise(r=>setTimeout(r,0));void game.runScript(()=>__SCRIPTS.mayor(game,game.world.ents.find(e=>e.id==='mayor')));0")
    for i in range(40):
        if await g.E("!!game.brawl"): break
        await g.E("(async()=>{game.ui.say&&(game.ui.say.chars=999);tap('a',.05);step(.2);await W8();0})()")
    await g.E("(async()=>{for(let i=0;i<60&&!game.brawl;i++){step(.05);await W8()}0})()")
    print(await g.E("(()=>{const b=game.brawl;return b.bodies.map(q=>[q.f.name,q.side,q.ctl,q.f.hp,q.scale||'',q.boss||'',q.r||'',Math.round(q.x),Math.round(q.y)].join(':')).join(' | ')})()"))
    r=await g.E("""(async()=>{const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1');me.f.hp=9999;me.max=9999;me.ctl='ai';const gt=b.bodies.find(q=>q.f.name==='THE MAYOR');for(const q of b.bodies)if(q.side==='foe'&&q!==gt){q.f.hp=0;q.state='down';q.gone=true};gt.gone=false
      const log=[];let hp=me.f.hp,last='';for(let i=0;i<450;i++){step(1/30);await W8();const d=Math.hypot(gt.x-me.x,gt.y-me.y);const s='me:'+me.state+' gt:'+gt.state+(gt.path?' path':'')+(gt.atk?'/'+(gt.atk.move||gt.atk.name||gt.atk.id||''):'');if(i%15==0||s!==last)log.push(i+' d'+d.toFixed(1)+' '+s+' hp'+(hp-me.f.hp));last=s}return log.slice(0,70).join('\\n')})()""")
    print(r)
run(f)
