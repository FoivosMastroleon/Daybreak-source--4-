from mt_h import *
async def f(g):
    await setup(g)
    # land for real on tall things, running
    P(await g.E("""(async()=>{const o=[];for(const [m,t] of [['lantern','stall'],['xaravgi','kiosk'],['hollow','trailer'],['xaravgi','busstop'],['xaravgi','vending'],['mountain','boulder'],['stadium','bleachers'],['xaravgi','bin'],['xaravgi','barrier'],['harbor','crates'],['moon','moonrock']]){game.loadMap(m,5,5,'down');const w=game.world,p=game.player;let done=0,ok=0,ex='';for(const s of w.shapes.filter(s=>s.t===t)){if(done>=6)break;for(const [d,dx,dy] of [['up',0,-1],['right',1,0],['left',-1,0]]){const x=dx?(dx>0?s.x0-16:s.x1+16):(s.x0+s.x1)/2,y=dy?s.y1+16:(s.y0+s.y1)/2;if(__walk.inside(game,x,y)||w.warpTiles.has((x>>4)+','+(y>>4)))continue;at(x>>4,y>>4,d);p.px=x-8;p.py=y-8.5;__input.down(d);__input.down('b');step(.12,1/60);tap('jump',.02);__input.up(d);__input.up('b');step(1.4,1/60);done++;const z=p.z;step(.4,1/60);if(z>0||t==='x')ok++;else ex+=d[0]+'('+(p.px+8-s.x0|0)+','+(p.py+8.5-s.y0|0)+') ';break}}o.push(m+' '+t+' '+ok+'/'+done+' '+ex)}return o.join('\\n')})()"""))
    await g.go('xaravgi',22,20,14); await g.E("near('kioskman')"); await g.E("st(.5)")
    P(await g.E("JSON.stringify({s:game.scene,b:game.busy,u:game.ui.active,c:!!game.cine,f:game.fade,d:!!game.drive,cl:!!game.climb,h:game.hiding,ph:game.player.hidden,m:game.player.moving,st:window.__seat&&window.__seat.st,fl:game.flyH,cr:game.player.crumple,act:(game.findAct()||{}).verb})"))
run(f)
