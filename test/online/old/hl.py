from mt_h import *
async def f(g):
    await setup(g)
    for m,x,y in [('mountain',28,30),('panorama',20,12)]:
        await g.go(m,x,y,14); await g.shot('zz',14,False)
        Q="""(()=>{const R=game.r3d,S=1.5/16,o=[];for(const [k,i] of R.insts||[])if(i.k&&i.k.root.visible&&Math.hypot(i.x-(game.player.px+8)*S,i.z-(game.player.py+9)*S)<4)o.push([typeof k==='string'?k:(k.id||k.name),i.x.toFixed(2),i.k.root.position.y.toFixed(2),i.z.toFixed(2),'el',R.w3.el(i.x,i.z).toFixed(2)].join(' '));o.push('pj me '+JSON.stringify(game.pj(game.player.px+8,game.player.py+9,0))+' h '+JSON.stringify(game.pj(game.player.px+8,game.player.py+9,20)));o.push('player '+game.player.px+','+game.player.py);return o.join('\\n')})()"""
        P(m+' on foot\n'+await g.E(Q))
        await g.E("(()=>{void game.runScript(()=>game.startBattle(Array(2).fill(['thug',4]),undefined,0,[],{street:true}));step(1,1/30);return 0})()"); await g.E("game.brawl.update=()=>{};0"); await g.shot('zz'+m,14,False)
        P(m+' fight\n'+await g.E(Q)+'\n'+await g.E("game.brawl.bodies.map(b=>b.id+' '+(b.x|0)+','+(b.y|0)+' ox '+b.ox+','+b.oy).join(' / ')"))
        await g.E("(async()=>{delete game.brawl.update;game.brawl.outcome='run';game.brawl.endT=.01;step(.5);await quiet(5)})()")
run(f)
