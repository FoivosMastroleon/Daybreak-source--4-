# the crew in fights: waits, Y calls him, no crew online, player 2 still plays him
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',22,20,13); await g.E("game.addTamaloo&&game.addTamaloo();game.set('solo',false);game.placeFollower();0")
    st="(async()=>{void game.runScript(()=>game.startBattle([['thug',3],['thug',3]],undefined,0,[],{street:true}));for(let i=0;i<40&&!game.brawl;i++)await fr(.05);await fr(.3);return game.brawl.bodies.filter(b=>b.side==='ally').map(b=>b.f.name+':'+b.ctl).join()+'|'+(game.brawl.reserve&&game.brawl.reserve.f.name)})()"
    r=await g.E(st); ok('alone: only you, Tank waits',r=='MARS:p1|TANK',r)
    await g.E("(()=>{const b=game.brawl;b.bodies.forEach(q=>{if(q.side==='foe'){q.f.hp=9999;q.max=9999}});0})()"); await g.shot('crew_wait',3,hud=True)
    r=await g.E("(async()=>{__input.down('y');await fr(.05);__input.up('y');await fr(1.2);const b=game.brawl;return b.bodies.filter(b=>b.side==='ally').map(b=>b.f.name+':'+b.ctl+':'+Math.round(Math.hypot(b.x-b.bodies?0:0,0))).join()+'|'+!!b.reserve})()"); ok('Y calls him',r.startswith('MARS:p1:0,TANK:ai') and r.endswith('|false'),r)
    await g.shot('crew_called',3,hud=True)
    r=await g.E("(async()=>{const b=game.brawl,me=b.bodies[0];me.f.hp=10;game.save.bag.koulouri=2;__input.down('y');await fr(.05);__input.up('y');await fr(.2);return me.f.hp})()"); ok('then Y eats again',r>10,r)
    await g.E("(async()=>{game.brawl.outcome='win';game.brawl.endT=0;await fr(3);game.busy=false;0})()")
    r=await g.E("(async()=>{__pads.p2=1;"+st[11:]); ok('player 2: Tank fights at once',r.startswith('MARS:p1,TANK:p2'),r); await g.E("(async()=>{__pads.p2=null;game.brawl.outcome='win';game.brawl.endT=0;await fr(3);game.busy=false;0})()")
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
