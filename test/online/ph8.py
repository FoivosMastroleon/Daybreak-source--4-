from mt_h import *
async def f(g):
    await setup(g)
    async def pic(n,m,js,x=5,y=5,k=14):
        await g.go(m,x,y,14); await g.E(js); await g.E("st(.6)"); await g.E("game.ui.toasts=[];0"); await g.shot(n,k,True)
    # everybody pushed up against a wall / a rock, one of them knocked out against it
    F="""(async(X,Y,D)=>{at(X,Y,'up');void game.runScript(()=>game.startBattle(Array(3).fill(['thug',4]),undefined,0,[],{street:true}));step(.2,1/30);await W8();const b=game.brawl,p=b.bodies.find(q=>q.ctl==='p1');p.f.hp=99;b.bodies.forEach((q,i)=>{if(q!==p){q.x=p.x+(i-2)*12;q.y=p.y+4;q.cd=9}});for(let i=0;i<30;i++){for(const q of b.bodies){q.vx=D[0]*70;q.vy=D[1]*70}step(1/30,1/30)}const v=b.bodies.filter(q=>q.side==='foe');v[0].f.hp=0;v[0].state='down';v[0].t=.45;v[0].lay=game.world.layAngle(v[0].x,v[0].y-4.5,-D[1]*Math.PI/2);for(const q of v)q.cd=9;game.update2=game.update;return b.bodies.map(q=>(q.x|0)+','+(q.y|0)).join(' ')})"""
    for n,m,x,y,d in [('h3','xaravgi',5,16,'[0,-1]'),('h4','xaravgi',28,16,'[0,-1]'),('h5','mountain',24,30,'[1,0]'),('h6','panorama',20,12,'[-1,0]')]:
        await g.go(m,x,y,14); P(await g.E(F+f"({x},{y},{d})")); await g.E("game.brawl.update=()=>{};game.ui.toasts=[];0"); await g.shot(n,14,True)
        await g.E("(async()=>{delete game.brawl.update;game.brawl.outcome='run';game.brawl.endT=.01;step(.5);await quiet(5)})()")
run(f)
