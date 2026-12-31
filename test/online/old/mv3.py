from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('panorama',52,34,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    print(await g.E("""(()=>{const p=game.player,w=game.world,o=[];const L=w.def.ladders.find(l=>l.x===52&&l.y===33);o.push(JSON.stringify(L));for(const dx of [0,4,-4]){p.z=p.zFrom=0;p.px=L.x*16+dx;p.py=L.y*16+9;p.x=L.x;p.y=L.y;game.climb=null;p.moving=false;o.push(dx+':'+[__walk.inside(game,p.px+8,p.py+8.5),__walk.inside(game,p.px+8,p.py+4.5)]);__input.down('up');for(let i=0;i<5;i++){step(.2);o.push(p.px.toFixed(1)+','+p.py.toFixed(1)+' '+!!game.climb)}step(3);__input.up('up');o.push('z'+p.z)}
      o.push(JSON.stringify(w.shapeAt[33*w.w+52].map(s=>[s.t,s.x0,s.y0,s.x1,s.y1])),JSON.stringify(w.decor.filter(d=>Math.hypot(d.x-840,d.y-536)<24)),JSON.stringify(w.ents.filter(e=>Math.hypot(e.px-832,e.py-528)<30).map(e=>e.id)));return o.join('\\n')})()"""))
    # playground pictures
    for i,(x,y) in enumerate([(18,25),(17,30)]):
        await g.go('xaravgi',x,y,13,dist=21,js=C); await g.E("step(0.5);0"); await g.E(C+"0"); await g.shot('pg%d'%i)
    # sitting on the playground bench
    await g.go('xaravgi',15,29,13,dist=13,js=C); await g.E("(()=>{const p=game.player;p.px=15.4*16;p.py=29*16-3;p.y=29;for(const e of game.world.ents)if(Math.hypot(e.x-15,e.y-30)<4)e.hidden=true;})();__input.down('down');step(.3);__input.up('down');0"); print(await g.E("[game.player.px,game.player.py,game.player.dir].join()")); await g.E("tap('a',0.05);0"); await g.E("step(4);0"); print(await g.E("__seat.st+' '+(game.ui.say?.text||'')")); await g.shot('pg2')
    # roof with the ring
    await g.go('avenue',14,20,14,js=C); 
    print(await g.E("""(()=>{const w=game.world,p=game.player;const c=[];for(let y=2;y<w.h-2;y++)for(let x=2;x<w.w-6;x++){const h=w.perch[y*w.w+x];if(h>2.5&&w.perch[y*w.w+x+1]===0){for(const k of [2,3]){const h2=w.perch[y*w.w+x+k];if(h2>2.5&&Math.abs(h2-h)<2.3&&![...Array(k-1)].some((_,i)=>w.perch[y*w.w+x+1+i]>0))c.push([x,y,k,h,h2])}}}const q=c[2]||c[0];if(!q)return 'none';p.x=q[0];p.y=q[1];p.px=q[0]*16;p.py=q[1]*16;p.z=p.zFrom=q[3];p.dir='right';p.faceA=0;__input.down('right');__input.down('run');step(.1);return JSON.stringify([c.length,q,game.landing])})()"""))
    await g.shot('pg3',n=14); await g.E("__input.up('right');__input.up('run');0")
run(f)
