# the menus with the new things in them
import sys
from strip import *
tag=sys.argv[1]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;for(const k of ['ch1Done','ch2Start','raGo','raDone','trIn','trDone','raMet8','raMet9','trDJ','trNarc'])game.set(k);game.save.gearBag={bigblunt:1,sceptre:1};game.set('job_bigroll','on');0"); await g.go('mountain',41,46,15)
    P(await E("JSON.stringify(Object.keys(game.save.flags).filter(k=>/met|seen/i.test(k)).slice(0,8))"))
    await E("(async()=>{game.busy=false;tap('start',.1);await st(.5)})()"); L=[]
    async def s(n,js,fr=2): r=await E("(async()=>{"+js+";await st(.6)})().catch(e=>String(e))"); (P(n+str(r)) if r else 0); await g.shot(f'a_{n}_{tag}',fr,hud=True); L.append(n)
    await s('fight',"game.pause.go('controls');game.pause.idx.controls=0;game.pause.page=2")
    await s('fightkb',"game.pause.idx.controls=1;game.pause.page=2")
    await s('jobs',"game.pause.go('jobs');await st(.2);for(let i=0;i<40&&!/Mountain/.test(JSON.stringify(game.pause.idx)+'');i++){if(i>17)break;tap('down',.05);await st(.05)}")
    await s('jobs2',"tap('up',.05)")
    await s('people',"game.pause.go('people');await st(.3);for(let i=0;i<20;i++){tap('down',.05);await st(.05)}")
    await s('items',"game.pause.go('items');await st(.5)")
    await s('items2',"tap('x',.05);await st(.3)")
    P(L)
run(f)
