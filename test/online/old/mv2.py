from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    maps=await g.E("Object.keys(game.maps)")
    tot=0; miss=[]
    for m in maps:
        r=await g.E("""(async(m)=>{const M=game.maps[m],D={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]},out=[];let n=0,hit=null;const sv=game.useWarp;game.useWarp=(q,d)=>{hit=q;game.player.px-=D[d][0]*3;game.player.py-=D[d][1]*3;return true};const os=game.onStep;game.onStep=()=>{};
          game.loadMap(m,M.w>>1,M.h>>1,'down');const p=game.player,w=game.world;w.ents.forEach(e=>e.hidden=true);w.vehicles.length=0;w.cars.length=0;
          for(const q of M.warps){const [dx,dy]=D[q.dir];let ok=false;for(const off of [0,-5,5]){hit=null;p.z=p.zFrom=0;p.moving=false;p.px=q.x*16-dx*14+(dy?off:0);p.py=q.y*16-dy*14+(dx?off:0);if(q.x*16-dx*14<0||q.y*16-dy*14<0)continue;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);game.busy=false;__input.down(q.dir);for(let i=0;i<30&&!hit;i++)step(1/30);__input.up(q.dir);if(hit&&hit.x===q.x&&hit.y===q.y&&hit.to===q.to||hit){ok=true}else if(off===0)out.push(q.x+','+q.y+q.dir+'>'+q.to+' at '+p.px.toFixed(0)+','+p.py.toFixed(0))}n++}
          game.useWarp=sv;game.onStep=os;return [n,out]})("MMM")""".replace("MMM",m))
        tot+=r[0]
        if r[1]: miss.append((m,r[1]))
    print('warps',tot,'missed',miss,flush=True)
    for m in ['xaravgi','avenue','panorama','kormazSt','petarSt','kritisSt','paliatzi']:
        r=await g.E("""(async(m)=>{game.loadMap(m,game.maps[m].w>>1,game.maps[m].h>>1,'down');const p=game.player,w=game.world,out=[];w.ents.forEach(e=>e.hidden=true);let ok=0,bad='',down=0;game.ui.toast=()=>{};
          for(const L of w.def.ladders||[]){p.z=p.zFrom=0;p.px=L.x*16+4;p.py=L.y*16+9;p.x=L.x;p.y=L.y;game.climb=null;p.moving=false;__input.down('up');step(3.4);__input.up('up');if(p.z>2.5)ok++;else bad+=' up'+L.x+','+L.y+'z'+p.z; if(p.z>2.5){p.px=L.x*16+3;p.py=(L.y-1)*16-1;p.x=L.x;p.y=L.y-1;__input.down('down');step(3.6);__input.up('down');if(p.z===0)down++;else bad+=' dn'+L.x+','+L.y+' '+p.px.toFixed(0)+','+p.py.toFixed(0)}}
          out.push('ladders '+(w.def.ladders||[]).length+' up '+ok+' down '+down+bad);
          const roofs=[];for(let y=0;y<w.h;y++)for(let x=0;x<w.w;x++)if(w.perch[y*w.w+x]>2.5)roofs.push([x,y]);const K={};let wrong=0,ex='';const inb=[];
          for(let i=0;i<400;i++){const [x,y]=roofs[Math.random()*roofs.length|0];const h=w.perch[y*w.w+x];p.px=x*16;p.py=y*16;p.x=x;p.y=y;p.z=p.zFrom=h;p.moving=false;p.jumpT=0;p.crumple=0;game.save.party[0].hp=84;game.busy=false;game.ui.say=null;
            const a=['left','right','up','down'],ks=Math.random()<.5?[a[Math.random()*2|0],a[2+(Math.random()*2|0)]]:[a[Math.random()*4|0]];ks.forEach(k=>__input.down(k));if(Math.random()<.6)__input.down('run');step(Math.random()*0.6,1/60);const q=__walk.plan(game);const x0=p.px,y0=p.py,z0=p.z;tap('jump',0.03);ks.forEach(k=>__input.up(k));__input.up('run');for(let t=0;t<60&&(p.moving||p.jumpT>0);t++)step(1/30);
            const kk=q.kind+(q.kind==='roof'?(Math.abs(q.z-z0)>.5?(q.z>z0?'^':'v'):''):'');K[kk]=(K[kk]||0)+1;const fx=p.px+8,fy=p.py+8.5;const good=p.z>2.5?Math.abs(__walk.topAt(w,fx,fy)-p.z)<.6:p.z>0?true:!(__walk.inside(game,fx,fy)&3);if(!good){wrong++;ex+=' '+kk+x0.toFixed(0)+','+y0.toFixed(0)+'>'+p.px.toFixed(0)+','+p.py.toFixed(0)+' z'+p.z}}
          out.push('jumps '+JSON.stringify(K)+' wrong '+wrong+ex);
          let sat=0,nb='';for(const b of w.def.objs.filter(o=>o.t==='bench')){for(const [ax,ay,d] of [[0.5,1.1,'up'],[-1,0.2,'right'],[2,0.2,'left']]){p.z=0;p.moving=false;p.px=(b.x+ax)*16;p.py=(b.y+ay)*16;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);p.dir=d;p.faceA=undefined;if(__walk.inside(game,p.px+8,p.py+8.5))continue;game.busy=false;tap('a',0.05);await new Promise(r=>setTimeout(r,0));for(let i=0;i<6&&__seat.st!=='sit';i++){step(0.5);if(game.ui.choice){tap('a',.05)}await new Promise(r=>setTimeout(r,0))}if(__seat.st==='sit')sat++;else nb+=' '+b.x+','+b.y+d+':'+__seat.st+(game.ui.say?game.ui.say.text.slice(0,20):'')+(game.ui.choice?'C':'');if(__seat.st!=='off'){__HOOKS.seatOff(game)}game.ui.say=game.ui.choice=null;game.busy=false}}
          out.push('bench sits '+sat+' failed'+nb);return m+': '+out.join('\\n   ')})("MMM")""".replace("MMM",m))
        print(r[:1500],flush=True)
run(f)
