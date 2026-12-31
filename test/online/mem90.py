import subprocess,json
from strip import *
def rss():
    o=subprocess.run("ps -eo rss,args | grep -i chrome | grep -v grep",shell=True,capture_output=True,text=True).stdout.splitlines(); t={}
    for l in o:
        r,a=l.split(None,1); k='gpu' if 'type=gpu' in a else 'rend' if 'type=renderer' in a else 'main'; t[k]=t.get(k,0)+int(r)//1024
    return t
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;window.__one=async()=>{game.lastTime=performance.now()-33;game.blind=false;game.frame(performance.now());game.blind=true;await new Promise(r=>setTimeout(r,0))};0"); print('start',rss(),flush=True)
    for m,x,y in [('xaravgi',25,22),('kritisSt',12,10),('stadium',20,20),('xaravgi',35,40)]:
        await g.go(m,x,y,15); await E("(async()=>{for(let i=0;i<24;i++){await st(.05);await __one()}})()")
        s=await E("(()=>{let px=0,n=0,big=[];const R=game.r3d,seen=new Set();const T=t=>{if(!t||!t.isTexture||!t.image||seen.has(t.source))return;seen.add(t.source);const w=t.image.width||0,h=t.image.height||0;px+=w*h;n++;if(w*h>4e6)big.push(w+'x'+h)};const V=o=>{for(const m of [].concat(o.material||[]))if(m)for(const k in m)T(m[k])};for(const w of R.worlds.values())w.group.traverse(V);return JSON.stringify([R.worlds.size,n,Math.round(px*4/1e6)+' MB',big.join(' '),Object.keys(game.worlds).length])})()"); print(m,rss(),s,flush=True)
run(f)
