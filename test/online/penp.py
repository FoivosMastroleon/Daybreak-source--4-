from mt_h import *
SPOTS=[('xaravgi',29,17),('xaravgi',4,17),('forest',20,25),('mountain',24,30),('panorama',20,12),('avenue',30,8)]
async def f(g):
    await setup(g); n=0
    for m,x,y in SPOTS:
        await g.go(m,x,y,13)
        await g.E("""(async()=>{game.save.party[0].hp=99;void game.runScript(()=>game.startBattle(Array(4).fill(['thug',4]),undefined,0,[],{street:true}));step(1.2,1/30);await W8();return 0})()""")
        for k in range(2):
            r=await g.E("""(async(k)=>{const w=game.world,ks=['left','right','up','down'];for(let t=0;t<900&&game.brawl;t++){const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1');me.f.hp=99;if(t%14===0){for(const d of ks)__input.up(d);__input.down(ks[Math.random()*4|0])}if(t%9===0)tap('x',.02);step(1/30,1/30);if(t%10===0)await W8();
              const q=game.brawl&&t>40&&b.bodies.find(q=>!q.gone&&q.side==='foe'&&(k?q.state==='down'&&q.t>.7:q.state!=='down')&&w.hits(q.x,q.y+5,5,false));if(q){for(const d of ks)__input.up(d);window.QQ=q;return q.state+' '+q.x.toFixed(0)+','+q.y.toFixed(0)+' me '+me.x.toFixed(0)+','+me.y.toFixed(0)}}for(const d of ks)__input.up(d);return 'none'})("""+str(k)+")")
            P(m+' '+r); await g.E("game.r3d.dbgCam=null;0"); await g.shot(f'pn{n}',1,True); n+=1
        await g.E("(async()=>{if(game.brawl){game.brawl.outcome='run';game.brawl.endT=.01;step(.5)}await quiet(5)})()")
run(f)
