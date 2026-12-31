from bt import *
async def f(g):
    await boot(g)
    B="game.newSave();game.scene='world';fl('v50','metGiorgio','ch1Done','o1Start','o1Ray','o1Done','ch2Start','ch2Done','ch3Start','ch3Done','momCar','momCarFree','momCarDone','o3Start');game.save.party[0].level=12;"
    await g.E(B+"game.loadMap('panorama',19,20,'left');game.save.time=2*1440+15*60;game.set('obj','');step(8);0"); print(await g.E("JSON.stringify(game.world.ents.filter(e=>e.id==='ray').map(e=>[e.x,e.y,e.px,e.py,e.seat&&{k:e.seat.k,up:e.seat.up,t:e.seat.t},e.sitK,e.sitPose,e.moving]))")); await g.shot('r_ray',3)
    await g.E("game.loadMap('xaravgi',18,14,'down');step(2);void game.takeDrug('lsd');0"); await g.E("quiet(5)"); await g.E("step(9);0"); print(await g.E("JSON.stringify([game.player.x,game.player.y,game.world.ents.filter(e=>e.id==='hatman').map(e=>[e.x,e.y])])")); await g.shot('r_hat',3); await g.E("{const h=game.world.ents.find(e=>e.id==='hatman');const i=game.r3d.still(LOOKS.hatman,'hatman','body',0.4);const c=document.createElement('canvas');c.width=i.width;c.height=i.height;const x=c.getContext('2d');x.fillStyle='#889';x.fillRect(0,0,c.width,c.height);x.drawImage(i,0,0);window.__png=c.toDataURL('image/jpeg')}0"); import base64; open('/home/claude/xaravgi/shots3d/r_body.jpg','wb').write(base64.b64decode((await g.E('__png')).split(',')[1]))
run(f)
