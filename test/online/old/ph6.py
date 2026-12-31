from mt_h import *
async def f(g):
    await setup(g)
    # land for real on tall things, running
    P(await g.E("""(async()=>{const o=[];for(const [m,t] of [['lantern','stall'],['xaravgi','kiosk'],['hollow','trailer'],['xaravgi','busstop'],['xaravgi','vending'],['mountain','boulder'],['stadium','bleachers'],['xaravgi','bin'],['xaravgi','barrier'],['harbor','crates'],['moon','moonrock']]){game.loadMap(m,5,5,'down');const w=game.world,p=game.player;let done=0,ok=0,ex='';for(const s of w.shapes.filter(s=>s.t===t)){if(done>=6)break;for(const [d,dx,dy] of [['up',0,-1],['right',1,0],['left',-1,0]]){const x=dx?(dx>0?s.x0-16:s.x1+16):(s.x0+s.x1)/2,y=dy?s.y1+16:(s.y0+s.y1)/2;if(__walk.inside(game,x,y)||w.warpTiles.has((x>>4)+','+(y>>4)))continue;at(x>>4,y>>4,d);p.px=x-8;p.py=y-8.5;__input.down(d);__input.down('b');step(.12,1/60);tap('jump',.02);step(.9,1/60);__input.up(d);__input.up('b');done++;const z=p.z;step(.4,1/60);if(z>0||t==='x')ok++;else ex+=d[0]+'('+(p.px+8-s.x0|0)+','+(p.py+8.5-s.y0|0)+') ';break}}o.push(m+' '+t+' '+ok+'/'+done+' '+ex)}return o.join('\\n')})()"""))
    async def pic(n,m,js):
        await g.go(m,5,5,14); await g.E(js); await g.E("st(.8)"); await g.E("game.ui.toasts=[];0"); await g.shot(n,14,True)
    await pic('h1','xaravgi',"(()=>{const v=game.world.vehicles.find(v=>v.kind==='bike');for(const [dx,dy,d] of [[-20,0,'right'],[20,0,'left'],[0,-20,'down'],[0,20,'up']])if(!__walk.inside(game,v.x+dx,v.y+dy)){at(0,0,d);const p=game.player;p.px=v.x+dx-8;p.py=v.y+dy-8.5;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);return 0}})()")
    await pic('h2','lantern',"near('soles')")
    await pic('h3','xaravgi',"(()=>{at(4,16,'up');void game.runScript(()=>game.startBattle(Array(4).fill(['thug',4]),undefined,0,[],{street:true}));step(6,1/30);return 0})()")
    await pic('h4','lantern',"(async()=>{const s=game.world.shapes.find(s=>s.t==='stall');at(5,5,'up');const p=game.player;p.px=(s.x0+s.x1)/2-8;p.py=s.y1+16-8.5;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);__input.down('up');__input.down('b');step(.1,1/60);tap('jump',.02);step(.8,1/60);__input.up('up');__input.up('b');return p.z})()")
run(f)
