from bt import *
async def f(g):
    await boot(g)
    await g.E("game.newSave();game.scene='world';fl('v50','metGiorgio');game.loadMap('xaravgi',18,14,'up');game.save.time=2*1440+15*60;game.set('obj','');step(.5);window.__look=LOOKS.hatman;{const e=game.world.ents.find(q=>q.id==='kormazGuy')||game.world.ents.find(q=>!q.hidden&&q.def&&q!==game.player);e.look=LOOKS.hatman;e.id='hatman2';e.x=e.fx=18;e.y=e.fy=12;e.px=18*16;e.py=12*16;e.dir='down';game.__h=e}0")
    await g.E("game.cine={t:1,dur:9,from:{x:0,y:0},to:{x:0,y:0},caps:[],sepia:0,jail:0,letter:0,rain:false,next:false,skip:false,shot3d:{kind:'portrait',look:LOOKS.hatman,id:'ph',tint:'#8a4ac8'}};0"); await g.E("game.guideOverride=()=>null;game.set('noStoryGuide');0"); await g.shot('r_port',3,True)
run(f)
