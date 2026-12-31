from ck_h import *
import sys
PAIRS=sys.argv[1].split(',') if len(sys.argv)>1 else ['xaravgi:left','xaravgi:down','xaravgi:up','xaravgi:right']
async def f(g):
    E=g.E; await setup(g); await E(ADV); await E("window.__noTips=1;0"); g.errs=[]
    rows=[]
    for p in PAIRS:
        m,d=p.split(':')
        r=await E("""(async()=>{const m='%s',d='%s',G=game;const w=G.maps[m].warps.filter(q=>q.seam&&q.dir===d);if(!w.length)return 'no seam';const q=w[Math.floor(w.length/2)];const B={left:[4,0],right:[-4,0],up:[0,4],down:[0,-4]}[d];G.save.time=11*60;G.loadMap(m,q.x+B[0],q.y+B[1],d);G.busy=false;await adv(4,true);return m+' '+d+' -> '+q.to+' near '+(G.near||[]).map(n=>n.id+(n.d|0)).join(',')+' nb '+G.r3d.nb.map(n=>n.n.id).join(',')})()"""%(m,d))
        print(r,flush=True)
        ims=[await pic(g,2,(0,0,1200,900))]
        a=await E("""(async()=>{const k='%s',G=game;__input.down(k);const L=[];let last=null,jump=0,sw=0;for(let i=0;i<110;i++){const id0=G.save.map;await adv(1,false);const q=G.r3d.proj(G.player.px+8,G.player.py+8,0);if(last){const j=Math.hypot(q.x-last.x,q.y-last.y);if(G.save.map!==id0){sw=i;L.push('switch@'+i+' to '+G.save.map+' jump '+j.toFixed(2)+' fade '+G.fade)}else jump=Math.max(jump,j)}last=q}__input.up(k);return JSON.stringify({L,maxjump:+jump.toFixed(2),map:G.save.map,x:G.player.x,y:G.player.y,fade:G.fade,busy:G.busy,say:!!G.ui.say})})()"""%d)
        print(a,flush=True); ims.append(await pic(g,2,(0,0,1200,900))); rows.append(ims)
    w,h=rows[0][0].size; sheet([[x.resize((w*2//3,h*2//3)) for x in r] for r in rows],'seam1')
    print('ERR',[e for e in g.errs][:6])
run(f)
