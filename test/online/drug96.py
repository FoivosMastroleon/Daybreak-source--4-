# what every drug looks like: python drug96.py name map,x,y,distance,hour kind[:seconds left] ...   (kinds: zoap stogie coke crash lsd bad pey mdma xtc dmt ale dizzy dream moon dwarfs sober)
from ck_h import *
import sys
SET="""window.__badtrip=false;window.drug=(k,left)=>{const g=game,D=g.drugT;g.zoapT=0;g.dizzyT=0;Object.assign(D,{coke:0,crash:0,lsd:0,pey:0,dmt:0,mdma:0,xtc:0});g.buruxiT=0;g.aleT=0;g.badK=0;g.warpK=0;__morph.t=0;if(k==='zoap')g.zoapT=left||45;if(k==='stogie')g.buruxiT=left||25;if(k==='coke')D.coke=left||22;if(k==='crash')D.crash=left||12;if(k==='lsd'||k==='bad')D.lsd=left||38;if(k==='pey')D.pey=left||45;if(k==='dmt')D.dmt=left||20;if(k==='mdma')D.mdma=left||30;if(k==='xtc')D.xtc=left||25;if(k==='ale')g.aleT=left||40;if(k==='dizzy')g.dizzyT=left||10;if(k==='dream'||k==='moon'||k==='dwarfs'){g.warpKind=k;g.warpK=1}if(k==='bad')g.badK=1;for(const q of Object.values(g.r3d.trip.u))if(typeof q.value==='number')q.value=0;};0"""
async def f(g):
    E=g.E; await setup(g); await E(ADV); await E("window.__noTips=1;game.entered=async()=>{};game.playIntro=()=>{};0"); await E(SET); R=[]
    m,x,y,d,h=sys.argv[2].split(',')
    await E(f"(async()=>{{game.busy=false;game.ui.say=null;game.save.time={h}*60;window.__dist={d};game.loadMap('{m}',{x},{y},'down');await adv(8,true);await new Promise(r=>setTimeout(r,60));await adv(4,true)}})()")
    for s in sys.argv[3:]:
        k,_,left=s.partition(':'); await E(f"drug('{k}',{left or 0})"); await E("(async()=>{for(let i=0;i<9;i++)await adv(10,false);for(let i=0;i<14;i++)await adv(1,true)})()")
        if k=='bad': await E("game.badK=1")
        R.append(await pic(g,1,(0,0,1200,900)))
    n=2 if len(R)>1 else 1; w,h=R[0].size; k=1 if n==1 else .8; sheet([[q.resize((int(w*k),int(h*k))) for q in R[i:i+n]] for i in range(0,len(R),n)],sys.argv[1]); print('ERR',[e for e in g.errs if 'railing' not in e][:6])
run(f)
