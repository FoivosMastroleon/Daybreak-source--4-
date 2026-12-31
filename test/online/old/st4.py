exec(open('/home/claude/st2.py').read().split("async def f(g):")[0])
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    for team in []:
        pass

    # crystal in a boss fight
    print('glass',await g.E("""(async()=>{game.busy=false;game.ui.say=game.ui.choice=null;game.fade=game.fadeTarget=0;game.brawl=null;game.scene='world';game.loadMap('xaravgi',18,22,'down');game.save.party[0].hp=200;game.save.bag={moonglass:3};void game.startBattle([['gioni',9]],'GIONI',0,[]);for(let i=0;i<8;i++){step(.05);await W8()}const b=game.brawl;const me=b.bodies.find(q=>q.ctl==='p1'),f=b.bodies.find(q=>q.side==='foe');me.x=f.x-20;me.y=f.y;step(.1);tap('inv',.05);return JSON.stringify([f.open,f.state,game.save.bag,b.free_])})()""")); await g.shot('b1',hud=True)
    await g.E("game.busy=false;game.brawl=null;game.scene='world';game.ui.say=null;game.loadMap('avenue',20,13,'down');game.save.time=1100;game.save.party[0].hp=84;0")
    await g.E("(async()=>{const w=game.world,p=game.player,e=w.ents.filter(e=>e.def&&e.def.ped!==undefined&&!e.hidden)[0];p.px=e.px-13;p.py=e.py;p.dir='right';p.faceA=0;p.faceDir='right';void game.startBattle([['hooligan',6],['graffiti',6]],undefined,0,w.ents.filter(e=>e.def&&e.def.ped!==undefined&&!e.hidden).slice(0,2),{street:true});for(let i=0;i<20;i++){step(.05);await W8()}for(let i=0;i<30;i++){const b=game.brawl;if(!b)break;const me=b.bodies.find(q=>q.ctl==='p1'),f=b.bodies.find(q=>q.side==='foe'&&!q.gone);if(!f)break;if(Math.hypot(f.x-me.x,f.y-me.y)<14&&i>8){tap('a',.12);break}step(.1);await W8()}})()"); await g.shot('b2',hud=True)
run(f)
