from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',14,14,9)
    for i in range(5):
        await g.E("fr(.5)")
        print(await g.E("""(()=>{const all=game.world.ents.filter(e=>e.seat);const e=all.find(q=>!q.hidden)||all[0];if(!e)return 'nobody';const tag=all.map(q=>q.id+(q.hidden?'(hidden)':'')+(q.seat.k)).join(',');if(!e)return 'nobody';const s=e.seat;return [e.id,e.x,e.y,(e.px/16).toFixed(2),(e.py/16).toFixed(2),'k',s.k.toFixed(2),'up',s.up,'t',s.t.toFixed(1),'fx',s.fx,s.fy,'b',s.b.x,s.b.y,'sitK',e.sitK,'busy',game.busy,game.scene,tag,e.hidden,window.__sk,window.__sk2,window.__sk3].join(' ')})()"""))
run(f)
