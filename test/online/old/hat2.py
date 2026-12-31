from mt_h import *
async def f(g):
    await g.E("(s)=>{game.resume(s)}", json.load(open('/home/claude/sbot_save.json'))); await g.E("step(1);0")
    P(await g.E("['o3Start','o3Talk','ch4Start','noStoryGuide'].map(k=>k+'='+game.flag(k)).join()+' '+game.busy+' '+game.scene+' '+game.fade+' lsd '+JSON.stringify(game.save.bag)+game.drugT.lsd+' loading '+game.loading+' form '+!!game.form+' cine '+!!game.cine+' brawl '+!!game.brawl+' ui '+game.ui.active"))
    P(await g.E("(()=>{const o=[];const e=game.hatT;try{step(1)}catch(x){o.push(String(x))}return o.join()+(game.ui.say?JSON.stringify(game.ui.say.text):'')+' '+(game.ui.choice?game.ui.choice.opts.join():'')+' chase '+!!game.chase+' watch '+!!game.watch+' wanted '+game.wanted+' hidden '+game.player.hidden+' z '+game.player.z+' moving '+game.player.moving})()")); await g.E("step(9);0"); P(await g.E("JSON.stringify(game.save.bag)+' '+(game.ui.say&&game.ui.say.text)+' '+game.busy"))
run(f)
