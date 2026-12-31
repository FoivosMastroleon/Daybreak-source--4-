from ck_h import *
import sys
async def f(g):
    E=g.E; await setup(g); await E(ADV); await E("window.__noTips=1;game.entered=async()=>{};game.playIntro=()=>{};0")
    R=[]
    for spec in sys.argv[2:]:
        m,x,y,d,h=spec.split(',')
        await E(f"(async()=>{{game.busy=false;game.ui.say=null;game.save.time={h}*60;window.__dist={d};game.loadMap('{m}',{x},{y},'down');await adv(8,true);await new Promise(r=>setTimeout(r,60));await adv(4,true)}})()")
        R.append(await pic(g,2,(0,0,1200,900)))
    n=2 if len(R)>1 else 1; rows=[R[i:i+n] for i in range(0,len(R),n)]
    w,h=R[0].size; sheet([[x.resize((w*3//4,h*3//4)) for x in r] for r in rows],sys.argv[1]); print('ERR',[e for e in g.errs if 'railing' not in e][:6])
run(f)
