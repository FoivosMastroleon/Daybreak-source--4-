# flying from one area into the next: through every side that leads somewhere, as a hawk and on three substances
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a,flush=True); v or bad.append(n)
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    ex=json.loads(await E("JSON.stringify(Object.entries(game.maps).filter(([k,m])=>!m.indoor).flatMap(([k,m])=>(m.exits||[]).map(e=>[k,e.side,e.to])))")); seen=set(); L=[]
    for m,s,t in ex:
        if (m,s,t) not in seen: seen.add((m,s,t)); L.append((m,s,t))
    print(len(L),'ways out'); await E("game.set('raidPending',false);game.set('ambushPending',false);game.save.wanted=0;0")
    modes={'drugs':"game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;game.zoapT=0;0",'hawk':"game.save.flags.forms=['hawk'];0"}
    for mode in ('drugs','hawk'):
        wrong=[]
        for i,(m,s,t) in enumerate(L[::3] if mode=='drugs' else L):
            if mode=='drugs': await E(modes[mode])
            r=await E("""(async(m,s,t,mode)=>{game.busy=false;game.ui.say=game.ui.choice=null;const d=game.maps[m],e=d.exits.find(e=>e.side===s&&e.to===t);__flight.st='off';game.flyH=0;if(mode==='hawk')game.drugT.coke=game.drugT.lsd=game.drugT.pey=0;const G={L:[2,e.cy],R:[d.w-3,e.cy],T:[e.cx,2],B:[e.cx,d.h-3]}[s];game.loadMap(m,Math.round(G[0]),Math.round(G[1]),'down');game.fade=game.fadeTarget=0;game.calmT=game.clock+999;await fr(.1);
              if(mode==='hawk'){game.save.flags.forms=['hawk'];__forms.S.e=60;__forms.S.id='';game.form=null;__forms.change(game,'hawk',true);game.hawkGo=true}else{game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;__flight.hold=false}
              await fr(.2);if(__flight.st==='off')return 'did not take off '+mode;__flight.st='fly';game.player.px=G[0]*16;game.player.py=G[1]*16;const K={L:'left',R:'right',T:'up',B:'down'}[s],P0=[game.player.px,game.player.py];__input.down(K);let n=0,low=99,maps=0,last=m;for(;n<150;n++){await fr(1/30);if(game.save.map!==last){maps++;last=game.save.map;if(maps===1)setTimeout(()=>0,0);__input.up(K)}if(game.save.map!==m&&game.fade===0&&!game.busy)break;}__input.up(K);await fr(.4);const p=game.player,w=game.world;
              return JSON.stringify([game.save.map,maps,__flight.st,+(game.flyH||0).toFixed(1),p.flying,Math.round(p.px/16),Math.round(p.py/16),w.w,w.h,game.form&&game.form.id,game.scene])})('%s','%s','%s','%s')"""%(m,s,t,mode))
            try: q=json.loads(r); good=q[0]==t and q[1]==1 and q[2]=='fly' and q[3]>8 and q[4] and 1<=q[5]<=q[7]-2 and 1<=q[6]<=q[8]-2 and (mode=='drugs' or q[9]=='hawk')
            except Exception: good=False
            if not good: wrong.append((m,s,t,r))
        ok(f'{mode}: out of every side, still flying',not wrong,wrong[:6])
    # land after a crossing: on something you can stand on, and walk away
    r=await E("""(async()=>{__input.down('z');await fr(.05);__input.up('z');__input.down('a');await fr(.05);__input.up('a');for(let i=0;i<300&&__flight.st!=='off';i++)await fr(1/30);const p=game.player,w=game.world;return JSON.stringify([__flight.st,p.z,!!w.solid[p.y*w.w+p.x],w.perchAt(p.x,p.y),!!p.flying])})()"""); q=json.loads(r); ok('then he lands on free ground or a roof',q[0]=='off' and (not q[2] or q[1]>2.5) and not q[4],r)
    # a side that leads nowhere: he simply stays
    r=await E("""(async()=>{const [k,m]=Object.entries(game.maps).find(([k,m])=>!m.indoor&&!m.dream&&m.exits&&!m.exits.some(e=>e.side==='R'));game.form=null;__forms.S.id='';game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;game.loadMap(k,m.w-4,Math.round(m.h/2),'right');__flight.hold=false;__flight.st='off';game.busy=false;await fr(.2);if(__flight.st==='off')return 'x';__flight.st='fly';__input.down('right');await fr(3);__input.up('right');return k+' '+(game.save.map===k)+' '+__flight.st})()"""); ok('no way out there: nothing happens',r.endswith('true fly'),r)
    # wears off on the way
    r=await E("""(async()=>{game.loadMap('xaravgi',3,20,'left');__flight.hold=false;__flight.st='off';game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;await fr(.2);__flight.st='fly';game.player.px=30;__input.down('left');let i=0;for(;i<120&&!game.busy;i++)await fr(1/30);game.drugT.coke=0;for(;i<300&&(game.busy||game.fade>0);i++)await fr(1/30);__input.up('left');await fr(8);const p=game.player,w=game.world;return JSON.stringify([game.save.map,__flight.st,!!w.solid[p.y*w.w+p.x],p.z])})()"""); q=json.loads(r); ok('it wears off in between: he comes down over there',q[0]!='xaravgi' and q[1]=='off' and (not q[2] or q[3]>2.5),r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
