from mt_h import *
async def f(g):
    await setup(g)
    await g.go('panorama',20,11,14); await g.E("(()=>{void game.runScript(()=>game.startBattle(Array(3).fill(['thug',4]),undefined,0,[],{street:true}));step(2.4,1/30);return 0})()"); await g.E("game.brawl.update=()=>{};game.ui.toasts=[];0"); await g.shot('i1',16,True)
    await g.E("(async()=>{delete game.brawl.update;game.brawl.outcome='run';game.brawl.endT=.01;step(.5);await quiet(5)})()")
    await g.go('xaravgi',22,20,14); await g.E("near('kioskman')"); await g.E("st(.6)"); await g.E("game.ui.toasts=[];0"); await g.shot('i2',16,True)
    await g.go('moon',22,14,14); await g.E("(()=>{__input.down('up');step(.1,1/60);tap('jump',.02);__input.up('up');step(.75,1/60);return 0})()"); await g.E("game.ui.toasts=[];0"); await g.shot('i3',10,True)
    await g.go('xaravgi',22,20,14); P(await g.E("""(()=>{const w=game.world,s=w.shapes.find(s=>s.t==='kiosk'),p=game.player;at(5,5,'up');p.px=(s.x0+s.x1)/2-8;p.py=s.y1+18-8.5;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);__input.down('up');__input.down('b');step(.08,1/60);tap('jump',.02);__input.up('up');__input.up('b');step(1.2,1/60);return p.z})()""")); await g.E("game.ui.toasts=[];0"); await g.shot('i4',10,True)
run(f)
