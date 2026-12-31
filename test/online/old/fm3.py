from bt import *
async def f(g):
    await boot(g)
    print(await g.E("""(async()=>{for(const k in __forms.FORMS){__forms.learn(game,k);game.set('formTip_'+k)}window.st=async(s)=>{for(let t=0;t<s;t+=.1){step(.1);await W8()}};const o=[];game.loadMap('panorama',30,14,'right');await st(.3);game.busy=false;const rs=game.runScript;game.runScript=function(f){o.push('SCRIPT '+String(f).slice(0,160));return rs.call(this,f)};__forms.change(game,'mole');await st(.2);tap('x',.05);let c=0;const am=game.addMoney;const t0=game.ui.toast;game.ui.toast=function(x){o.push(x);return t0.call(this,x)};for(const d of ['right','down','left','up','right','down','left','up']){__input.down(d);for(let i=0;i<24;i++){await st(.1)}o.push(game.world.tile(game.player.x,game.player.y)+' '+game.busy);__input.up(d)}return o.join('\\n')})()"""))
    await g.shot('fm_mole',4,True)
    await g.E("""(async()=>{tap('x',.05);await st(.5);game.ui.toasts=[];__forms.formOff(game);game.loadMap('xaravgi',22,20,'right');await st(.3);__forms.S.e=60;__forms.change(game,'hawk');game.save.time=2*1440+13*60;tap('x',.05);await st(2.4);__input.down('right');step(.4)})()"""); await g.shot('fm_hawk',6,True)
run(f)
