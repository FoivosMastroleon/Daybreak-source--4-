from bt import *
async def f(g):
    await boot(g)
    for n in ['bot_save_old','bot_save_ch2','bot_save']:
        d=json.load(open(f'/home/claude/{n}.json')); d=d.get('save',d)
        print(n, d['party'][0]['name'], '|', d['flags'].get('obj'), '=>', await g.E("(s)=>{game.resume(s);return game.save.party.map(p=>p.name).join()+' | '+game.flag('obj')}", d))
    await g.E("game.newSave();game.scene='world';0")
    B="fl('v50','metGiorgio','hasLaptop','laptopDelivered','hasCloner','hasDolphin','toolsDelivered','ch1Done','o1Start','o1Ray','o1Done','ch2Start','ch2Done','ch3Start','ch3Done','o2Start','o2Book','o3Start');game.save.party[0].level=12;game.save.respect=31;game.save.money=340;game.heal();"
    await g.E(B+"game.loadMap('xaravgi',29,16,'up');game.save.time=2*1440+22*60;game.set('obj','');step(1);0"); await g.shot('p_smoke',3)
    await g.E("game.loadMap('panorama',17,21,'up');game.save.time=2*1440+15*60;step(1);0"); await g.shot('p_ray',3)
    await g.E("game.loadMap('xaravgi',22,20,'down');step(.5);game.set('ch4Start',false);void game.takeDrug('lsd');0"); await g.E("quiet(6)"); await g.E("step(16);0"); await g.E("{const h=game.world.ents.find(e=>e.id==='hatman');if(h){const p=game.player;p.dir='up'}}0"); await g.shot('p_hat',3)
    await g.E("game.drugT.lsd=0;game.set('ch3Start',false);game.set('o2Shop',false);game.set('o3Start',false);game.objective('Two pages, two leads: ask what\\'s in the back room of the shop by the market, and find the inspector\\'s sample on a rooftop of the square.');game.pendingIntro=null;game.ui.obj=null;step(3);0"); await g.shot('p_hud',3,True)
    await g.E("game.scene='title';game.ui.toasts=[];step(.3);0"); await g.shot('p_title',3,True)
run(f)
