from mt_h import *
async def f(g):
    await setup(g)
    P(await g.E("""(async()=>{const o=[];for(const k of ['driveTut','driveTut2','seenAvenue'])game.set(k);for(const [m,name,X0,Y0,W,H] of [['xaravgi','BYTE ME',0,14,9,7],['xaravgi','Smokehouse',25,15,9,8],['lantern','row',0,4,35,9],['canal','market',0,4,20,7],['harbor','docks',18,4,44,11],['stadium','front',0,4,56,6]]){
      let n=0,bad=0,ex='',inside=0;for(const kind of ['car','bike'])for(let r=0;r<14;r++){game.drive=null;game.player.hidden=false;game.loadMap(m,X0+1,Y0+1,'down');const w=game.world;let v=w.vehicles.find(v=>v.kind===kind);if(!v){const q=Object.values(game.worlds).flatMap(w=>w.vehicles).find(v=>v.kind===kind);if(!q)continue;v=Object.assign(Object.create(Object.getPrototypeOf(q)),q);w.vehicles.push(v)}
       let ok=false;for(let t=0;t<200&&!ok;t++){v.x=(X0+Math.random()*W)*16;v.y=(Y0+Math.random()*H)*16;v.ang=Math.random()*6.28;const q=game.vehPen(v,v.x,v.y,v.ang);ok=q.wall+q.veh===0&&w.tile(Math.floor(v.x/16),Math.floor(v.y/16))!=='X'}if(!ok)continue;if(game.busy||game.ui.active){for(let z=0;z<12&&(game.busy||game.ui.active);z++){tap('a',.04);await st(.3)}}v.speed=0;v.rider=null;v.stolen=true;game.drive=v;game.player.hidden=true;n++;
       const ks=['left','right','up','down'];for(let s=0;s<7;s++){const a=ks[Math.random()*4|0],b=ks[Math.random()*4|0];__input.down(a);__input.down(b);step(.6,1/30);__input.up(a);__input.up(b);if(game.save.map!==m)break}
       if(game.save.map!==m||!game.drive)continue;let mv=0;const x=v.x,y=v.y;for(const a of ks){__input.down(a);step(1.1,1/30);__input.up(a);mv=Math.max(mv,Math.hypot(v.x-x,v.y-y));if(game.save.map!==m){mv=99;break}}if(mv<14){bad++;ex+=' '+kind+' '+(v.x/16).toFixed(1)+','+(v.y/16).toFixed(1)}
      }o.push(m+' '+name+' drives '+n+' stuck '+bad+ex)}game.drive=null;return o.join('\\n')})()"""))
run(f)
