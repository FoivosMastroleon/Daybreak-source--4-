from mt_h import *
import sys
SPOTS=[('clubhouse',9,7),('restaurant',7,8),('netcafe',6,6),('office',5,5),('home',3,5),('moon',22,20),('dream',21,24),('dwarfs',23,28)]
async def f(g):
    await setup(g)
    await g.E("""window.PEN=async(m,X,Y,sec,n)=>{game.loadMap(m,X,Y,'down');const w=game.world;let b0=0;{let k=w.blocked(X,Y,game.player);if(k)for(let r=1;r<6&&k;r++)for(let i=-r;i<=r&&k;i++)for(let j=-r;j<=r;j++)if(!w.blocked(X+i,Y+j,game.player)){at(X+i,Y+j,'down');k=false;break}}
      game.busy=false;const ped=w.ents.filter(e=>!e.hidden&&e.def&&e.def.ped!==undefined&&Math.hypot(e.x-game.player.x,e.y-game.player.y)<9).slice(0,2);
      game.save.party[0].hp=99;void game.runScript(()=>game.startBattle(Array(n).fill(['thug',4]),undefined,0,ped,{street:true}));step(.1);await W8();
      const R=game.r3d,V=R.scene.position.clone();const rec={},ks=['left','right','up','down'];let fr=0,dn=0,ds=0,worst=null,tele=0;const last=new Map();
      const inside=(fx,fy,h)=>{const tx=Math.floor(fx/16),ty=Math.floor(fy/16);if(tx<0||ty<0||tx>=w.w||ty>=w.h)return 'edge';if(w.full[ty*w.w+tx])return 'wall '+tx+','+ty;for(const s of w.shapeAt[ty*w.w+tx])if(!(s.soft&&w.knocked.has(s.tiles[0]))&&fx>s.x0&&fx<s.x1&&fy>s.y0&&fy<s.y1&&(s.tall||h<.7))return s.t;return ''};
      let dir='left';for(let t=0;t<sec*30&&game.brawl;t++){const b=game.brawl;if(!b)break;const me=b.bodies.find(q=>q.ctl==='p1');if(me){me.f.hp=99}for(const q of b.bodies)if(q.side==='foe'&&q.f.hp<9&&t<sec*24)q.f.hp=20;
        if(t%14===0){__input.up(dir);dir=ks[Math.random()*4|0];__input.down(dir)}if(t%9===0)tap('x',.02);
        game.update?0:0;step(1/30,1/30);if(t%10===0)await W8();if(!game.brawl)break;{const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').map(q=>Math.hypot(q.x-me.x,q.y-me.y));if(f.length){dn++;ds+=Math.min(...f)<26?1:0}}
        const L=[...b.bodies.filter(q=>!q.gone).map(q=>['F:'+q.side+':'+q.state,q,q.x,q.y-4.5,'brawl'+q.id]),...w.ents.filter(e=>!e.hidden&&Math.hypot(e.px-me.x,e.py-me.y)<170).map(e=>['N:'+(e.panic>0?'panic':e.downT>0?'down':e.moving?'walk':'idle')+(e.seat?'seat':''),e,e.px+8,e.py+8.5,0])];
        for(const [k,q,x,y] of L){const r=rec[k]=rec[k]||{n:0,c:0,h:0,ex:{}};r.n++;const c=k[0]==='F'&&q.state!=='enter'?w.bulky(x,y,6.3)||(q.state==='down'&&q.t>.4&&[8,14,19].some(d=>w.bulky(x-Math.cos(q.lay)*d,y-Math.sin(q.lay)*d,2.5))):w.hitShapes(x,y,2)||inside(x,y,0);if(c&&!q.seat){r.c++;const e=inside(x,y,0)||'touch '+(w.shapeAt[Math.floor(y/16)*w.w+Math.floor(x/16)][0]||{}).t;r.ex[e]=(r.ex[e]||0)+1}
          const l=last.get(q);if(l&&Math.hypot(l[0]-x,l[1]-y)>9&&k[0]==='F'&&t>12){tele++;(window.TL=window.TL||[]).push(m+' t'+t+' '+q.side+' '+q.state+' '+l.map(v=>v|0)+'>'+(x|0)+','+(y|0)+' me '+(me.x|0)+','+(me.y-4.5|0))};last.set(q,[x,y])}
        
      }__input.up(dir);const out=Object.entries(rec).filter(([k,r])=>r.c).map(([k,r])=>k+' '+r.c+'/'+r.n+' '+JSON.stringify(r.ex).slice(0,120)).join('; ');const st=game.brawl?'':'(ended)';if(game.brawl){game.brawl.outcome='run';game.brawl.endT=.01;step(.3)}return m+' '+X+','+Y+' jumps>9px:'+tele+' contact '+(100*ds/(dn||1)|0)+'%'+' '+st+' | '+out};0""")
    for m,x,y in SPOTS: P(await g.E(f"PEN('{m}',{x},{y},14,4)")); await g.E("quiet(10)")
    P('\n'.join(await g.E('window.TL||[]')))
    P(await g.E("""(async()=>{game.loadMap('moon',22,28,'up');const p=game.player;at(21,8,'up');let r='';for(const [x,y,d] of [[21,7,'up'],[22,7,'up'],[20,6,'right'],[23,6,'left']]){if(game.world.blocked(x,y,p))continue;at(x,y,d);r+=x+','+y+' '+((game.findAct()||{}).verb)+'; ';}step(.1);tap('a',.05);step(.3,1/30);return r+' say '+(game.ui.say&&game.ui.say.text)})()"""))
run(f)