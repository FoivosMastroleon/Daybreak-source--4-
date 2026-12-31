from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    for m in ['xaravgi','avenue','panorama','kormazSt','petarSt','kritisSt','paliatzi','forest']:
        print(await g.E("""(()=>{game.loadMap('MMM',5,5,'down');const w=game.world,p=game.player,D={up:-Math.PI/2,down:Math.PI/2,left:Math.PI,right:0};w.ents.forEach(e=>e.hidden=true);let none=[],n=0,acr=0;for(const b of w.def.blds){let dr=0,ro=0,lad=(w.def.ladders||[]).some(l=>l.x>=b.x&&l.x<b.x+b.w&&l.y===b.y+b.h),any=0;for(let y=b.y;y<b.y+b.h;y++)for(let x=b.x;x<b.x+b.w;x++){const h=w.perch[y*w.w+x];if(!(h>2.5))continue;any=1;p.px=x*16;p.py=y*16;p.z=h;for(const d in D){p.dir=p.faceDir=d;p.faceA=D[d];const q=__walk.plan(game);if(q.kind==='drop')dr++;}}if(any){n++;if(!dr&&!lad)none.push(b.x+','+b.y)}}return 'MMM roofs '+n+' without a way down: '+none.join(' ')})()""".replace('MMM',m)))
    # hold left after landing: real walking speed check at a wall-hugging diagonal along a building
    print(await g.E("""(()=>{game.loadMap('xaravgi',26,31,'down');const p=game.player,w=game.world;w.ents.forEach(e=>e.hidden=true);p.z=p.zFrom=0;const x0=p.px=24.5*16,y0=p.py=20*16;p.x=24;p.y=20;__input.down('down');__input.down('right');step(1.5);__input.up('down');__input.up('right');return [x0,y0,p.px.toFixed(0),p.py.toFixed(0)].join()})()"""))
run(f)
