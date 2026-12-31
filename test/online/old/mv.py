# free movement: walks random directions on every outdoor map and indoors; never inside anything, never stuck; roofs too
from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    # speeds straight and diagonal
    print(await g.E("""(()=>{const p=game.player,out=[];const go=(ks,t)=>{p.px=18*16;p.py=21*16;p.x=18;p.y=21;ks.forEach(k=>__input.down(k));const a=[p.px,p.py];step(t,1/60);ks.forEach(k=>__input.up(k));const d=Math.hypot(p.px-a[0],p.py-a[1])/t/16;out.push(ks.join('+')+' '+d.toFixed(2)+' '+p.dir+' '+(p.faceA*57.3).toFixed(0));step(0.3)};
      go(['left'],0.5);go(['left','down'],0.5);go(['right'],0.5);go(['right','up','run'],0.4);return out.join(' | ')})()"""))
    for m in ['xaravgi','avenue','panorama','kormazSt','petarSt','kritisSt','paliatzi','forest','dream','moon','home','netcafe','market','restaurant','cafe','clubhouse','themap','casagrande']:
        r=await g.E("""(async(m)=>{const M=game.maps[m];game.set('trip',null);__morph.t=0;const W=M.warps[0];let sx=M.w>>1,sy=M.h>>1;game.loadMap(m,sx,sy,'down');const w=game.world,p=game.player;const open=[];for(let y=1;y<w.h-1;y++)for(let x=1;x<w.w-1;x++)if(!w.blocked(x,y,p)&&!w.warpTiles.has(x+','+y))open.push([x,y]);
          let bad=0,stuck=0,ex='',steps=0,maxStay=0,runs=0;const save=game.useWarp;game.useWarp=()=>false;const onStep=game.onStep;game.onStep=()=>{};const wa=w.def.encounters;w.def.encounters=null;
          for(let r=0;r<70;r++){const o=open[Math.random()*open.length|0];p.px=o[0]*16;p.py=o[1]*16;p.x=o[0];p.y=o[1];p.z=p.zFrom=0;p.moving=false;game.busy=false;game.ui.say=game.ui.choice=null;w.ents.forEach(e=>{if(e.def&&e.def.trainer)e.hidden=true});
            for(let s=0;s<6;s++){const a=['left','right','up','down'],ks=Math.random()<.65?[a[Math.random()*2|0],a[2+(Math.random()*2|0)]]:[a[Math.random()*4|0]];ks.forEach(k=>__input.down(k));if(Math.random()<.5)__input.down('run');const x0=p.px,y0=p.py;for(let t=0;t<18;t++){step(1/30);steps++;const b=__walk.inside(game,p.px+8,p.py+8.5,2.9);if((b&3)&&!(p.z>0)&&!p.moving){bad++;if(!ex)ex=m+' '+p.px.toFixed(0)+','+p.py.toFixed(0)+' b'+b}} ks.forEach(k=>__input.up(k));__input.up('run');if(Math.random()<.35){tap('jump',0.05);step(0.9)}if(game.climb)step(3)}
            // can he leave this spot in some direction?
            let mv=0;for(const k of ['left','right','up','down']){const x=p.px,y=p.py;__input.down(k);step(0.25);__input.up(k);mv=Math.max(mv,Math.hypot(p.px-x,p.py-y));}runs++;if(mv<4){stuck++;ex+=' STUCK '+m+' '+p.px.toFixed(0)+','+p.py.toFixed(0)+' z'+(p.z||0)}
            if(r%10==9)await new Promise(q=>setTimeout(q,0));}
          game.useWarp=save;game.onStep=onStep;w.def.encounters=wa;return m+' steps '+steps+' inside '+bad+' stuck '+stuck+'/'+runs+' '+ex})("MMM")""".replace("MMM",m))
        print(r,flush=True)
run(f)
