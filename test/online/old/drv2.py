from bt import *
import re
src=open('/home/claude/drv.py').read()
BASE=re.search(r'BASE="(.*?)"\n',src).group(1)
CAR=re.search(r"(window\.car=.*?return 1\});0",src).group(1).replace("const s=game.world.vehicles.find(v=>v.kind==='car'&&!v.ai)||Object.values(game.worlds).flatMap(w=>w.vehicles).find(v=>v.kind==='car');","const s=window.tpl;")
async def f(g):
    await boot(g); await g.E(BASE+"game.loadMap('avenue',28,18,'down');step(.5);window.tpl=game.world.vehicles.find(v=>v.kind==='car');"+CAR+";0")
    PRE="fl('ch2WheelsDone','gunDone','ch2Done','o2Start','o2Done','ch3Start','runnerCaught','petarJoined','ch3Done','momCar','momCarFree','momCarDone','o3Start','o3Talk','o3Done','ch4Start','ch4Deal','binoCar','binoCarDone','ch4Done','forestStart','forestDone','o4End','ch5Start','beatPanaz1','beatPanaz2','beatPanaz3');game.set('hasGun',false);"
    if 't' in sys.argv[1]:
        await g.E(PRE+"game.set('ch5Tail');game.loadMap('avenue',4,13,'down');step(.3);void game.runScript(()=>__SCRIPTS.onEnter(game,null));step(.5);car(RM.px('avenue',3*16)+90,RM.py('avenue',13*16),'x');0")
        print(await g.E("JSON.stringify([game.world.vehicles.find(q=>q.tag==='nio').ai,game.world.vehicles.filter(v=>v.tag).map(v=>[v.tag,v.x|0,v.y|0])])"))
        for k in range(8):
            print(await g.E("(async()=>{let n=0;while(n++<14){await W8();const v=game.world.vehicles.find(q=>q.tag==='nio');if(!v||!game.drive){step(.12,1/30);if(game.ui.say||game.ui.choice)tap('a',.04);continue}const d=game.drive;d.x=v.x-95;d.y=v.y;d.speed=0;step(.12,1/30)}const v=game.world.vehicles.find(q=>q.tag==='nio');return v?[v.x|0,v.y|0,v.speed|0,v.ai&&v.ai.i,v.ai&&v.ai.done,game.watch&&game.watch.label,game.flag('ch5Tailed')].join():'no nio '+game.flag('ch5Tailed')+' '+game.flag('obj')})()"))
    if 't' in sys.argv[1]:
        print(await g.E("(()=>{const v=game.world.vehicles.find(q=>q.tag==='nio');return JSON.stringify({solid:[-1,0,1].map(j=>[0,1,2,3,4].map(i=>game.world.solid[(Math.floor(v.y/16)+j)*game.world.w+Math.floor(v.x/16)+i]).join('')),near:game.world.vehicles.filter(q=>q!==v&&Math.hypot(q.x-v.x,q.y-v.y)<130).map(q=>[q.tag||q.kind,q.x|0,q.y|0]),ents:game.world.ents.filter(e=>!e.hidden&&Math.hypot(e.px+8-v.x,e.py+8-v.y)<70).map(e=>[e.id,e.px,e.py,!!e.def]),pl:[game.player.px,game.player.py,game.player.hidden],pen:JSON.stringify(game.vehPen(v,v.x+2,v.y,v.ang))})})()"))
    if 'c' in sys.argv[1]:
        await g.E(PRE+"fl('ch5Done','o5Start','o5String','o5Done','ch6Start','ch6Proof','ch6Card');game.loadMap('avenue',14,8,'down');step(.3);void game.runScript(()=>__SCRIPTS.onEnter(game,null));step(.5);0"); print(await g.E("[game.watch&&game.watch.label,JSON.stringify(game.guideTile())].join()"))
        r=await g.E("(async()=>{let n=0;const L=[];while(n++<300&&!game.flag('ch6CardGot')){await W8();const c=game.world.vehicles.find(q=>q.tag==='courier');if(!c)break;const l=game.watch&&game.watch.label;if(!L.length||L[L.length-1]!==l)L.push(l);if(!game.drive)car(c.x+40,c.y+30,'x');else if(n>40){game.drive.x=c.x-14;game.drive.y=c.y}step(.12,1/30)}return n+' '+L.join(' > ')})()"); print(r); print(await g.E("quiet(20)")); await show(g,'courier')
run(f)
