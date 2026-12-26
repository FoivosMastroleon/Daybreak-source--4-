from bt import *
async def f(g):
    await g.go('xaravgi',22,20,12); await g.E("step(.5);0"); await g.shot('v_title',2,True)
    await boot(g)
    await g.E("fl('metGiorgio','ch1Done','o1Start','ch2Start','ch3Start','o2Start','v50');game.save.party[0].level=9;0")
    for n,m,x,y in [('v_byte','xaravgi',5,16),('v_smoke','xaravgi',32,20),('v_ribs','xaravgi',17,8),('v_ray','panorama',25,22),('v_duke','avenue',18,20),('v_park','avenue',56,12),('v_club','kormazSt',18,11)]:
        await g.E(f"game.loadMap('{m}',{x},{y},'up');game.save.time=2*1440+12*60;step(1);0"); await g.shot(n,2,True)
    await g.E("game.loadMap('xaravgi',22,20,'down');void game.runScript(()=>__film(game,60));0"); 
    for k in range(3):
        await g.E("(async()=>{let n=0;while(n++<80&&!(game.cine&&game.cine.t>4.2)){await W8();step(.1,1/30)}})()"); await g.shot('v_night%d'%k,2,True); await g.E("tap('a',.04);step(.3,1/30);0")
    await g.E("(async()=>{let n=0;while(n++<60&&game.cine){await W8();tap('start',.04);step(.3,1/30)}})()")
    await g.E("void game.runScript(()=>game.playIntro());0")
    for k in range(5):
        await g.E("(async()=>{let n=0;while(n++<120&&!(game.cine&&game.cine.t>%f)){await W8();step(.1,1/30)}})()"%(3 if k==0 else 5.8)); await g.shot('v_in%d'%k,2,True); await g.E("tap('a',.04);step(.3,1/30);0"); await g.E("(async()=>{let n=0;while(n++<60&&game.cine&&game.cine.t>1){await W8();step(.1,1/30)}})()")
run(f)
