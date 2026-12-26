from mt_h import *
import sys
async def f(g):
    await setup(g)
    await g.go('xaravgi',22,20,13); await g.E("game.set('driveTut');game.set('driveTut2');game.save.party[0].gear={outfit:'bomber',acc:'',shoes:''};game.ui.objSeen='';0")
    want=sys.argv[1:]
    async def s(n,js,k=3):
        if want and n not in want: return
        r=await g.E(js); P(n+' '+str(r)); await g.shot(n,k,True)
    await s('u_hud',"(async()=>{at(22,20,'down');step(1);return game.ui.objLine})()",32)
    await s('u_say',"(async()=>{void game.say('Look, it is very simple. You carry the bag to the Smokehouse, you do not open the bag, and you do not ask why the bag is ticking.','Honey Bob');step(3);})()")
    await s('u_ask',"(async()=>{tap('a');step(.2);if(game.ui.say)tap('a');void game.ask('You want a pretzel?',['YES','NO','WHAT KIND OF PRETZEL?'],'Honey Bob',1);step(1)})()")
    await g.E("(async()=>{for(let i=0;i<8&&game.ui.active;i++){tap('b');await W8()}})()")
    await g.E("game.runScript(()=>game.startMenu());step(.3);0")
    for t in ['game','map','items','crew','jobs','people','respect','settings','controls']:
        await s('u_'+t,f"game.pause.go('{t}');step(.5);game.pause.tab",2 if t!='game' else 6)
    await s('u_ctl2',"game.pause.go('controls');game.pause.idx.controls=1;step(.3);0")
    await s('u_tabs',"game.pause.go('settings','tabs');step(.3);0")
    await g.E("game.pause.close();step(.5);0")
    await s('u_wheel',"__emo.open(game);__emo.W.sel=1;__emo.W.moved=true;__input.down('emote');step(.5);0",24)
run(f)
