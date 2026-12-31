import sys; sys.path.insert(0, '/home/claude'); from h import *
calm="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    E=g.E
    for n,(m,x,y) in enumerate([('xaravgi',18,8),('xaravgi',6,20),('xaravgi',27,18),('xaravgi',50,50),('avenue',30,10),('avenue',50,10),('petarSt',11,8),('kritisSt',19,9),('paliatzi',14,8),('kormazSt',17,10),('xaravgi',40,40),('panorama',48,35)]):
        await g.go(m, x, y, 14, 22, "game.player.hidden = true;"); await E("(() => { for (let i=0;i<3;i++) { "+calm+" game.update(1/30); } game.player.hidden = true; game.player.z = game.player.zFrom = 0; })()"); await g.shot(f'lk{n}', 6)
    print(await E("""(async () => { game.wait = async () => {}; game.fadeTo = async () => {}; game.say = async () => {}; game.save.respect = 160; game.loadMap('xaravgi', 20, 13, 'down'); const o = []; const pr = game.startBattle([['hooligan', 4]], 'PUNK', 10); await new Promise(r => setTimeout(r, 5)); o.push(game.scene + ' allies ' + game.brawl.bodies.filter(b => b.side === 'ally').map(b => b.f.name)); return o.join(); })()"""))
run(f)
