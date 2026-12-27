# 7.3 fixes: punching on a roof, the bus stop, chairs in the way, flying and walking diagonally as an animal
from mt_h import *
bad=[]
def ok(n,c,x=''): print(('ok   ' if c else 'FAIL ')+n,x,flush=True); (None if c else bad.append(n))
async def f(g):
    await setup(g)
    # --- a roof: find one, stand on it, punch
    await g.go('xaravgi',20,20,15)
    r=await g.E("""(()=>{const w=game.world;for(let y=2;y<w.h-2;y++)for(let x=2;x<w.w-2;x++){const k=y*w.w+x;if(w.perch[k]>2.5&&w.perch[k-1]===w.perch[k]&&w.perch[k+1]===w.perch[k]&&w.perch[k-w.w]===w.perch[k]&&w.perch[k+w.w]===w.perch[k])return [x,y,w.perch[k]]}})()""")
    await g.E(f"(()=>{{at({r[0]},{r[1]},'right');const p=game.player;p.z=p.zFrom={r[2]};step(1/30);__input.down('x');step(1/30);__input.up('x');return 0}})()")
    t=await g.E("(()=>{const p=game.player;const a=p.punchT;for(let i=0;i<20;i++)step(1/30);return [a,p.z]})()"); ok('a punch on a roof',t[0]>0,t)
    # --- the bus at the lantern stop (a car used to steal the button)
    await g.go('lantern',16,6,15)
    v=await g.E("(async()=>{at(16,6,'down');step(1/30);const a=game.findAct();return a&&a.verb})()"); ok('the lantern bus stop says Ride',v=='Ride',v)
    await g.E("game.save.money=50;(async()=>{game.findAct().run()})();0"); await asyncio.sleep(.3)
    r=await g.E("(async()=>{for(let i=0;i<40&&!game.ui.choice;i++){step(1/30);if(game.ui.say)tap('a',.04);await W8()}const o=game.ui.choice&&game.ui.choice.opts;if(!o)return 'no choice';game.ui.choice.idx=0;tap('a',.04);return o[0]})()")
    q=await g.E("quiet(40)"); m=await g.E("game.save.map"); ok('the bus takes you somewhere',m!='lantern',[r,q,m])
    # --- a chair in the way gets pushed, not walked through
    await g.go('gyros',3,7,15)
    r=await g.E("""(()=>{const L=game.world.loose;if(!L||!L.length)return 'no chairs';const c=L.find(c=>!c.held);const p=game.player;at(3,7,'right');step(1/30);c.x=p.px+8+24;c.y=p.py+8.5;const x0=c.x,y0=c.y;
       __input.down('right');let min=99;for(let i=0;i<30;i++){step(1/30);min=Math.min(min,Math.hypot(c.x-(p.px+8),c.y-(p.py+8.5)))}__input.up('right');return [Math.round(Math.hypot(c.x-x0,c.y-y0)),+min.toFixed(1),Math.round(p.px),Math.round(p.py),x0,game.busy,game.scene,p.moving]})()""")
    ok('walking into a chair pushes it',isinstance(r,list) and r[0]>3 and r[1]>4,r)
    # --- the hawk flies diagonally, smoothly
    await g.go('xaravgi',20,20,15)
    await g.E("__forms.learn(game,'hawk');__forms.change(game,'hawk',true);__forms.S.e=999;0"); await g.E("(()=>{for(let i=0;i<30;i++)step(1/30)})()")
    await g.E("game.flag&&0;__input.down('jump');step(1/30);__input.up('jump');for(let i=0;i<70;i++)step(1/30);0")
    st=await g.E("__flight.st"); ok('the hawk is up',st=='fly',st)
    r=await g.E("""(()=>{const p=game.player;const x0=p.px,y0=p.py;__input.down('right');__input.down('down');const P=[];for(let i=0;i<45;i++){step(1/30);P.push([p.px,p.py])}__input.up('right');__input.up('down');
      let jerk=0;for(let i=2;i<P.length;i++){const a=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]),b=Math.hypot(P[i-1][0]-P[i-2][0],P[i-1][1]-P[i-2][1]);jerk=Math.max(jerk,Math.abs(a-b))}
      return [Math.round(p.px-x0),Math.round(p.py-y0),+((p.faceA||0)*180/Math.PI).toFixed(0),+jerk.toFixed(2)]})()""")
    ok('the hawk flies down-right at 45 degrees, smoothly',r[0]>40 and abs(r[0]-r[1])<6 and abs(r[2]-45)<3 and r[3]<1.5,r)
    # analog stick at 30 degrees
    r=await g.E("""(()=>{const p=game.player;const x0=p.px,y0=p.py;const v0=__input.vec;__input.vec=()=>({x:Math.cos(0.52),y:Math.sin(0.52)});for(let i=0;i<40;i++)step(1/30);__input.vec=v0;const a=Math.atan2(p.py-y0,p.px-x0)*180/Math.PI;return +a.toFixed(0)})()""")
    ok('and at any angle of the stick',abs(r-30)<5,r)
    await g.E("__input.down('jump');step(1/30);__input.up('jump');for(let i=0;i<150;i++)step(1/30);0"); st=await g.E("[__flight.st,game.player.moving,game.player.z]"); ok('and lands',st[0]=='off',st)
    # --- the wolf walks diagonally and faces that way
    await g.E("__forms.formOff(game);for(let i=0;i<40;i++)step(1/30);__forms.learn(game,'wolf');__forms.change(game,'wolf',true);for(let i=0;i<40;i++)step(1/30);0")
    r=await g.E("""(()=>{const p=game.player;at(20,20,'down');const x0=p.px,y0=p.py;__input.down('left');__input.down('down');for(let i=0;i<20;i++)step(1/30);__input.up('left');__input.up('down');return [Math.round(p.px-x0),Math.round(p.py-y0),+((p.faceA||0)*180/Math.PI).toFixed(0),p.dir,p.faceDir]})()""")
    ok('the wolf walks down-left and faces down-left',r[0]<-15 and abs(r[0]+r[1])<6 and abs(r[2]-135)<4,r)
    await g.E("game.r3d&&(game.r3d.zoom=0.5);0"); await g.shot('wolf_diag',3)
    print('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
run(f)
