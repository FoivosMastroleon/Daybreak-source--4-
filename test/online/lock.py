from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('panorama',30,24,13)
    await g.E("(async()=>{void game.runScript(()=>game.startBattle([['thug',4],['thug',4],['thug',4]],undefined,0,[],{street:true}));for(let i=0;i<40&&!game.brawl;i++)await fr(.05);await fr(.5);const b=game.brawl;window.me=b.bodies.find(q=>q.ctl==='p1');me.f.hp=me.max=999;b.bodies.filter(q=>q.side==='foe').forEach((q,i)=>{q.f.hp=q.max=900;q.ctl='x';q.x=me.x+[30,-30,0][i];q.y=me.y+[0,0,25][i]});0})()")
    r=await g.E("(async()=>{__input.down('lock');await fr(.05);__input.up('lock');await fr(.1);return me.lock?Math.round(me.lock.x-me.x)+','+Math.round(me.lock.y-me.y):'none'})()"); ok('lock on the nearest',r!='none',r)
    r=await g.E("(async()=>{const a=me.lock;const L=[];for(const [x,y] of [[-1,0],[0,1],[1,0]]){__input.rstick={x,y};await fr(.1);__input.rstick=null;await fr(.1);L.push(Math.round(me.lock.x-me.x)+','+Math.round(me.lock.y-me.y))}return L.join(' ')})()"); ok('the right stick picks the one that way',all(abs(int(a)-c)<3 and abs(int(b)-d)<3 for q,(c,d) in zip(r.split(),((-30,0),(0,25),(30,0))) for a,b in [q.split(',')]),r)
    r=await g.E("(async()=>{__input.down('right');__input.down('down');await fr(.4);__input.up('right');__input.up('down');const want=(()=>{const dx=me.lock.x-me.x,dy=me.lock.y-me.y;return Math.abs(dx)>=Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up')})();const d=me.dir;__input.down('x');await fr(.05);__input.up('x');await fr(.05);return [want,d,me.dir].join(' ')})()"); ok('walking and hitting keep facing him',len(set(r.split()))==1,r)
    await g.shot('lock',1,hud=True)
    r=await g.E("(async()=>{__input.down('lock');await fr(.05);__input.up('lock');await fr(.1);return String(me.lock)})()"); ok('click again: off',r=='null',r)
    r=await g.E("(async()=>{__input.down('lock');await fr(.05);__input.up('lock');await fr(.1);const a=me.lock;a.f.hp=0;a.state='down';await fr(.2);return me.lock&&me.lock!==a?'next':'?'})()"); ok('he goes down: the next one',r=='next',r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
