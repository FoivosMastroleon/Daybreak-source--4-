# playground of the square: what the collision map says against what is drawn
from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    print(await g.E("JSON.stringify(game.maps.xaravgi.objs.filter(o=>['slide','swings','seesaw','rider','fence','sandbox','bench','gate','bush','hedge','bin','lamp','tree'].includes(o.t)&&o.y>=20&&o.y<36).map(o=>[o.t,o.x,o.y,o.v||0,o.w||'',o.h||'']))"))
    print(await g.E("(()=>{game.loadMap('xaravgi',22,20,'down');const w=game.world,o=[];for(let y=18;y<36;y++){let s=String(y).padStart(2)+' ';for(let x=8;x<36;x++){const i=y*w.w+x;s+=w.full[i]?'W':w.solid[i]?(w.low[i]?'l':'#'):w.def.ground[y][x];}o.push(s)}return o.join('\\n')})()"))
    for i,(x,y) in enumerate([(13,25),(20,26),(27,26),(20,31)]):
        await g.go('xaravgi',x,y,13,dist=17,js=C); await g.E("step(0.5);"+C+"game.player.hidden=true;for(const e of game.world.ents)e.hidden=true;0")
        await g.shot('pg%d'%i)
        # overlay: every 2 px where a body can't stand
        pts=await g.E("""(()=>{const w=game.world,out=[];const p=game.player,cx=p.px+8,cy=p.py+8;for(let y=cy-90;y<cy+80;y+=2)for(let x=cx-110;x<cx+110;x+=2)if(w.hits(x,y,1,false)){const q=game.r3d.proj(x,y,1.5);out.push([q.x/240,q.y/176])}return out})()""")
        from PIL import Image,ImageDraw
        im=Image.open(O+'pg%d.jpg'%i).convert('RGB'); d=ImageDraw.Draw(im,'RGBA')
        for a,b in pts:
            if 0<a<1 and 0<b<1: d.ellipse([a*im.width-4,b*im.height-4,a*im.width+4,b*im.height+4],fill=(255,0,60,150))
        im.save(O+'pg%d.jpg'%i)
run(f)
