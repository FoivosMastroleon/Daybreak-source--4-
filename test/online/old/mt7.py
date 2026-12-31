from mt_h import *
from PIL import Image
async def f(g):
    await setup(g)
    await g.E("game.set('ch2Start');game.set('obj','');game.loadMap('panorama',30,18,'down');game.save.time=3*1440+13*60;0"); await g.E("st(.5)"); await g.E("game.world.ents.forEach(e=>e.hidden=true);window.__dist=11;0")
    for i in (1,2):
        for y in ('down',):
            await g.E(f"game.player.dir='{y}';game.player.faceA=undefined;__mt.B.on=true;game.player.yoga={i};game.player.wob=0;0"); await g.shot(f'p{i}{y[0]}',12)
    await g.E("__mt.B.on=false;game.player.yoga=0;game.player.hidden=true;0")
    # the new people up close
    await g.E("""for(const [i,k] of ['juniper','brannigan','hilda','pip','grubb','goblin','zenceo'].entries()){const m=game.maps;const d=[...m.mountain.npcs,...m.dwarfs.npcs].find(n=>n.look===k);const base=game.world.ents[0];const e=Object.assign(Object.create(Object.getPrototypeOf(base)),{...base,id:'zz'+k,hidden:false,look:window.__LK(k),x:26+i*1.35,y:18,dir:'down',faceDir:undefined,faceA:undefined,seat:null,sitK:0,moving:false,busy:true,act:undefined});e.px=e.x*16;e.py=18*16;e.fx=e.x;e.fy=18;game.world.ents.push(e)}window.__dist=14;0""")
    await g.shot('p_people',8)
run(f)
