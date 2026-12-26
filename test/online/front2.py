from mt_h import *
async def f(g):
    await setup(g)
    P(await g.E("""(async()=>{const o=[];for(const k of ['driveTut','driveTut2','seenAvenue'])game.set(k);const ks=['left','right','up','down'];
     for(const [m,kind,x,y,dir] of [['xaravgi','bike',.6,20.5,'left'],['xaravgi','bike',.6,20.7,'left'],['lantern','car',9.6,13.1,'down'],['lantern','car',12.9,13,'down'],['lantern','bike',.2,11.6,'left'],['canal','car',8.8,6.4,'left'],['canal','car',.3,7.8,'left'],['canal','car',.8,10.9,'left'],['canal','bike',.5,11.9,'left'],['stadium','bike',.7,5.2,'left'],['avenue','car',.6,11,'left']])for(const A of [0,1.57,3.14,-1.57]){
       game.drive=null;game.player.hidden=false;game.loadMap(m,3,m==='xaravgi'?22:6,'down');const w=game.world;let v=w.vehicles.find(v=>v.kind===kind);if(!v){const q=Object.values(game.worlds).flatMap(w=>w.vehicles).find(v=>v.kind===kind);v=Object.assign(Object.create(Object.getPrototypeOf(q)),q);w.vehicles.push(v)}
       v.x=x*16;v.y=y*16;v.ang=A;v.speed=0;v.stolen=true;v.rider=null;const q=game.vehPen(v,v.x,v.y,v.ang);game.drive=v;game.player.hidden=true;for(let z=0;z<12&&(game.busy||game.ui.active);z++){tap('a',.04);await st(.3)}
       const r=[];for(const a of ks){const X=v.x,Y=v.y;__input.down(a);step(2,1/30);__input.up(a);if(game.save.map!==m){r.push('EXIT '+game.save.map);break}r.push(Math.hypot(v.x-X,v.y-Y)|0)}
       o.push(m+' '+kind+' '+x+','+y+' ang '+A+' pen '+q.wall.toFixed(1)+'/'+q.veh.toFixed(1)+' -> '+r.join(' ')+(game.busy?' busy '+(game.ui.say&&game.ui.say.text):''))}return o.join('\\n')})()"""))
run(f)
