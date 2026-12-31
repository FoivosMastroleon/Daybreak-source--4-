from mt_h import *
async def f(g):
    await setup(g)
    P(await g.E("(()=>{const w=game.maps.sewers.ground;return [37,38,39,40].map(y=>w[y].slice(28,40).join('')).join('\\n')})()"))
    await g.go('xaravgi',22,20,14); await g.E("(()=>{for(const c of 'WARDROBE')dispatchEvent(new KeyboardEvent('keydown',{code:'Key'+c}));game.save.party[0].gear={outfit:'leather',shoes:'boots'};return 0})()"); await g.E("st(1)")
    await g.E("void game.runScript(()=>game.openInventory());0"); await g.E("st(.3)"); await g.E("tap('x',.05);0"); await g.E("(async()=>{for(let i=0;i<3;i++){tap('down',.05);await st(.05)}})()"); await g.shot('iv1',3,True); await g.E("(async()=>{for(let i=0;i<4;i++){tap('down',.05);await st(.05)};tap('right',.05);await st(.1)})()"); await g.shot('iv2',3,True); await g.E("(async()=>{for(let i=0;i<6;i++){tap('b',.05);await st(.2)}})()")
    # set bonus, effects
    for gear in [{'outfit':'leather','shoes':'boots','acc':'bandana'},{'outfit':'tracksuit','shoes':'volts','acc':'goldchain'},{'outfit':'hivis','shoes':'waders','acc':'duckchain'},{'outfit':'suit','shoes':'cowboy','acc':'watch'}]:
        await g.E(f"game.save.party[0].gear={json.dumps(gear)};0"); await g.E("st(.6)"); P(await g.E("TT()+' | run '+game.fxRun+' jump '+game.fxJump+' seen '+game.world.traffic.seen+' heat'"))
    # hi-vis: step in front of cars
    for gear in [{'outfit':'hoodie'},{'outfit':'hivis'}]:
        await g.E(f"game.save.party[0].gear={json.dumps(gear)};0"); await g.E("st(.5)")
        P(str(gear)+' hits '+str(await g.E("""(async()=>{let n=0;const o=game.vehicleHit;game.vehicleHit=()=>{n++};const w=game.world,t=w.traffic;for(let k=0;k<40;k++){for(let i=0;i<30;i++)t.step(1/30,game.player,null,false);const c=t.cars().find(c=>!c.turn&&!c.off&&c.v>50&&c.x>40&&c.y>40&&c.x<w.w*16-60&&c.y<w.h*16-60);if(!c)continue;const d={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]}[c.dir],p=game.player,x=p.x,y=p.y,px=p.px,py=p.py;p.px=c.x+c.w/2-8+d[0]*(c.w/2+22);p.py=c.y+c.h/2-8.5+d[1]*(c.h/2+22);p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);for(let i=0;i<20;i++)t.step(1/30,p,null,false);Object.assign(p,{x,y,px,py})}game.vehicleHit=o;return n})()""")))
run(f)
