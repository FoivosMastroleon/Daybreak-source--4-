exec(open('/home/claude/st2.py').read().split("async def f(g):")[0])
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    for m,x,y in [('panorama',30,20),('xaravgi',18,22),('avenue',22,12)]:
        await g.E(f"game.busy=false;game.brawl=null;game.scene='world';game.loadMap('{m}',{x},{y},'down');game.save.party[0].hp=84;void game.runScript(()=>game.startBattle([['drunk',6]],undefined,0,[],{{street:true}}));0"); await g.E("(async()=>{for(let i=0;i<8;i++){step(.05);await W8()}})()")
        for i in range(9):
            print(m,i,await g.E("""(async()=>{for(let q=0;q<60&&game.scene==='brawl';q++){const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1'),f=b.bodies.find(q=>q.side==='foe'&&!q.gone);const K=['up','down','left','right','run'];K.forEach(k=>__input.up(k));if(f){__input.down('run');const dx=me.x-f.x,dy=me.y-f.y;if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up')}step(1/30);if(q%10==0)await W8()}
            if(game.scene!=='brawl'){__input.up('run');return 'ended'}const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1'),f=b.bodies.find(q=>q.side==='foe');return ['me',me.x.toFixed(0),me.y.toFixed(0),me.state,'foe',f.x.toFixed(0),f.y.toFixed(0),f.state,f.gone,'hp',me.f.hp,'box',b.bx0,b.by0,b.bx1,b.by1,'far',b.farT.toFixed(1),'end',b.endT.toFixed(2),b.outcome].join(' ')})()"""))
run(f)
