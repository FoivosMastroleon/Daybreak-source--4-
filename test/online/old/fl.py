from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    print(await g.E("""(()=>{const p=game.player,o=[];const L=n=>o.push(n+' '+p.px.toFixed(0)+','+p.py.toFixed(0)+' z'+(p.z||0)+' fly'+(game.flyH||0).toFixed(1)+' '+p.dir);game.zoapT=60;game.drugT.coke=45;game.drugT.pey=60;step(3);L('up');__input.down('right');__input.down('down');step(1.5);__input.up('right');__input.up('down');L('flew');game.drugT.coke=0;game.drugT.pey=0;game.zoapT=0;step(5);L('down');__input.down('left');step(.6);__input.up('left');L('walk');return o.join('\\n')})()"""))
run(f)
