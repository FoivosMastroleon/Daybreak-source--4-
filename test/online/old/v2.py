from bt import *
async def f(g):
    await boot(g)
    await g.E("fl('metGiorgio','ch1Done','o1Start','ch2Start','ch3Start');0"); print(await g.E("game.migrate();game.flag('obj')"))
    async def film(call,n,names,at):
        await g.E(call)
        for k in range(n):
            await g.E("(async()=>{let n=0;while(n++<160&&!(game.cine&&game.cine.t>%f&&game.cine.t<%f&&game.fade<.05)){await W8();step(.1,1/30)}})()"%(at,at+3)); await g.shot(names+str(k),2,True)
            await g.E("(async()=>{let n=0,t=game.cine?game.cine.t:0;while(n++<200&&game.cine&&game.cine.t>=t){t=game.cine.t;await W8();step(.1,1/30)}})()")
        await g.E("(async()=>{let n=0;while(n++<60&&game.cine){await W8();tap('start',.04);step(.3,1/30)}})()")
    await g.E("game.loadMap('xaravgi',22,20,'down');0")
    await film("void game.runScript(()=>__film(game,60));0",3,'x_n',4.2)
    await g.E(C+"game.fade=game.fadeTarget=0;step(1);0"); await g.E(C+"0")
    await film("void game.runScript(()=>game.playIntro());0",5,'x_i',4.8)
run(f)
