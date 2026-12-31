from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    for m in ['petarSt','panorama','petarSt','xaravgi','kritisSt']:
        print(m, await g.E("""(()=>{const out=[];game.loadMap('MMM',game.maps['MMM'].w>>1,game.maps['MMM'].h>>1,'down');const p=game.player,w=game.world;w.ents.forEach(e=>e.hidden=true);for(const L of w.def.ladders){p.z=p.zFrom=0;p.px=L.x*16+4;p.py=L.y*16+9;p.x=L.x;p.y=L.y;game.climb=null;p.moving=false;__input.down('up');step(.3);out.push(L.x+','+L.y+' '+p.px.toFixed(0)+','+p.py.toFixed(0)+' climb '+!!game.climb+JSON.stringify([game.busy,game.fade,game.ui.active,!!game.cine,game.scene,__seat.st,game.ui.say?.text||'',p.shakeT,p.crumple]));__input.up('up');step(4)}return out.join('\\n ')})()""".replace('MMM',m)))
run(f)
