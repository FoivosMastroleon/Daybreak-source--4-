from mt_h import *
import json
async def f(g):
    await setup(g)
    s=json.load(open('/home/claude/sbot_save.json')); await g.E("(s)=>{game.resume(s)}",s)
    P(await g.E("""(async()=>{const o=[];for(let i=0;i<40;i++){await st(.5);if(game.ui.say||game.ui.choice||game.busy){o.push(i+' '+(game.ui.say&&game.ui.say.text));await quiet(20)}}o.push('lsd '+game.save.bag.lsd+' wanted '+game.wanted+' drive '+!!game.drive+' trip '+JSON.stringify(game.flag('trip'))+' o3 '+game.flag('o3Talk'));
      T.length=0;game.save.bag.lsd=0;void game.runScript(async()=>{await game.takeDrug('lsd')});await quiet(12);o.push('lsdT '+game.drugT.lsd);for(let i=0;i<40&&!ent('hatman');i++){await st(.4);if(game.ui.say)await quiet(5)}if(ent('hatman')){const p=game.player,h=ent('hatman');o.push('hat at '+h.x+','+h.y+' me '+p.x+','+p.y+' guide '+JSON.stringify(game.guideTile()));for(let k=0;k<4&&!game.flag('o3Talk');k++){const nr=near('hatman');await st(.2);const pp=[game.player.x,game.player.y,game.player.dir,game.player.moving,game.player.jumpT,game.player.shakeT,game.player.crumple,game.busy,game.ui.active];tap('a',.05);await st(.3);o.push('try '+k+' '+nr+' '+JSON.stringify(pp)+' say '+(game.ui.say&&game.ui.say.text)+' hat '+!!ent('hatman')+' lsd '+game.drugT.lsd.toFixed(0));await quiet(60)}}o.push('talk '+game.flag('o3Talk')+' obj '+game.flag('obj'));o.push(...T);return o.join('\\n')})()"""))
run(f)
