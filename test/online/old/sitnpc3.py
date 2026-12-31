from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',14,14,9)
    for i in range(5):
        await g.E("(async()=>{for(let i=0;i<15;i++){__HOOKS.tick(game,1/30)}await fr(.1);0})()") if i>2 else await g.E("fr(.5)"); print(await g.E("[game.fade,game.busy,game.ui.active,game.cine?1:0,game.scene,!!game.coop].join()"))
        print(await g.E("""(()=>{const e=game.world.ents.find(e=>e.seat);if(!e)return 'nobody';const s=e.seat;return [e.id,e.x,e.y,(e.px/16).toFixed(2),(e.py/16).toFixed(2),'k',s.k.toFixed(2),'up',s.up,'t',s.t.toFixed(1),'fx',s.fx,s.fy,'b',s.b.x,s.b.y,'sitK',e.sitK,'busy',game.busy,game.scene].join(' ')})()"""))
run(f)
