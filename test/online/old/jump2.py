from mt_h import *
import sys
MAPS=['xaravgi','avenue','panorama','forest','mountain','petarSt','lantern','stadium','canal','harbor','rustworks','hollow','overlook','kritisSt','kormazSt','paliatzi','sewers','moon','dream','home','cafe']
async def f(g):
    await setup(g); al={}
    await g.E("""window.JT=(m)=>{if(!game.maps[m])return {};game.loadMap(m,3,3,'down');const w=game.world,p=game.player,R={};game.busy=false;const seen={};
      for(const s of w.shapes){if((seen[s.t]=(seen[s.t]||0)+1)>14)continue;for(const [d,dx,dy] of [['right',1,0],['left',-1,0],['down',0,1],['up',0,-1]])for(const run of [1,0])for(const D of [4,9,16,24,34]){if(!run&&D>16)continue;
        const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2,x=dx?(dx>0?s.x0-D:s.x1+D):cx,y=dy?(dy>0?s.y0-D:s.y1+D):cy;if(x<4||y<4||x>w.w*16-4||y>w.h*16-4||__walk.inside(game,x,y))continue;
        p.px=x-8;p.py=y-8.5;p.x=Math.round(p.px/16);p.y=Math.round(p.py/16);p.z=p.zFrom=0;p.moving=false;p.dir=d;p.faceA=undefined;__input.down(d);if(run)__input.down('b');const q=__walk.plan(game);__input.up(d);__input.up('b');
        const lx=x+dx*q.d,ly=y+dy*q.d,on=q.z>0&&q.z<2.6,far=dx?(dx>0?lx>s.x1:lx<s.x0):(dy>0?ly>s.y1:ly<s.y0);const k=s.t+(run?' run':' walk');const r=R[k]=R[k]||{on:0,over:0,short:0,hop:0,wh:{}};const o=on?'on':q.kind==='hop'?'hop':far?'over':'short';r[o]++;if(o!=='on')r.wh[o+D]=(r.wh[o+D]||0)+1}}
      return R};0""")
    for m in MAPS:
        for k,v in (await g.E(f"JT('{m}')")).items():
            q=al.setdefault(k,dict(on=0,over=0,short=0,hop=0,wh={}))
            for z in ['on','over','short','hop']: q[z]+=v[z]
            for a,b in v['wh'].items(): q['wh'][a]=q['wh'].get(a,0)+b
    for k in sorted(al):
        v=al[k]; P(f"{k:22s} on {v['on']:3d} over {v['over']:3d} short {v['short']:3d} hop {v['hop']:3d}  {v['wh'] if v['on'] else ''}")
run(f)
