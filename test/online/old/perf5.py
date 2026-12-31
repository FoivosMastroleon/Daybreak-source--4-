from mt_h import *
async def f(g):
    await g.E("(s)=>{delete s.gearBag;s.map='xaravgi';s.x=2;s.y=17;game.resume(s)}", json.load(open('/home/claude/testsave.json'))); await setup(g); P(await g.E("game.save.map+' '+game.player.x+','+game.player.y+' solid '+game.world.solid[game.player.y*game.world.w+game.player.x]"))
    for m in ['xaravgi','rustworks','sewers']:
        P(m+' '+await g.E(f"(()=>{{game.loadMap('{m}',20,{21 if m!='rustworks' else 9},'down');const t0=performance.now();game.loadMap('{m}',20,{21 if m!='rustworks' else 9},'down');const t1=performance.now();for(let i=0;i<300;i++)game.world.traffic.step(1/60,game.player);const t2=performance.now();step(5,1/60);const t3=performance.now();return 'reload '+(t1-t0|0)+'ms traffic '+((t2-t1)/300).toFixed(3)+'ms/step update '+((t3-t2)/300).toFixed(2)+'ms'}})()"))
    # nap: cars keep moving and are spread out
    P(await g.E("""(()=>{game.loadMap('xaravgi',20,21,'down');step(30,1/30);const t=game.world.traffic,a=t.cars().map(c=>[c.x|0,c.y|0]);game.loadMap('avenue',20,18,'down');step(10,1/30);game.loadMap('xaravgi',20,21,'down');const b=t.cars().map(c=>[c.x|0,c.y|0]);const mv=b.map((q,i)=>Math.hypot(q[0]-a[i][0],q[1]-a[i][1])|0);return 'moved while away '+mv.join(',')+' speeds '+t.cars().map(c=>c.v|0).join()})()"""))
run(f)
