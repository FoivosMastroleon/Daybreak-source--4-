# jump kick, grab, knee, throw; enemies doing them too
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('panorama',30,24,13)
    st="(async()=>{void game.runScript(()=>game.startBattle([['thug',4]],undefined,0,[],{street:true}));for(let i=0;i<40&&!game.brawl;i++)await fr(.05);await fr(.3);const b=game.brawl;window.me=b.bodies.find(q=>q.ctl==='p1');window.fo=b.bodies.find(q=>q.side==='foe');me.f.hp=me.max=999;fo.f.hp=fo.max=500;fo.ctl='x';return 1})()"
    PUT="me.x=fo.x-{d};me.y=fo.y;me.dir='right';me.state='idle';me.cd=0;fo.state='idle';fo.inv=0;fo.vx=fo.vy=0;"
    await g.E(st)
    r=await g.E("(async()=>{"+PUT.format(d=24)+"__input.down('jump');await fr(.05);__input.up('jump');await fr(.08);__input.down('x');await fr(.05);__input.up('x');const s=[];for(let i=0;i<20;i++){await fr(1/30);s.push(me.state+'/'+fo.state)}return [...new Set(s)].join(' ')+' hp '+fo.f.hp})()"); ok('jump kick floors him','jkick' in r and 'floor' in r,r)
    await g.shot('m_jk',1,hud=True)
    await g.E("(async()=>{await fr(1.4);0})()")
    r=await g.E("(async()=>{"+PUT.format(d=6)+"__input.down('grab');await fr(.05);__input.up('grab');await fr(.1);const a=me.state+'/'+fo.state;for(let k=0;k<2;k++){__input.down('x');await fr(.05);__input.up('x');await fr(.3)}const hp=fo.f.hp;return a+' after knees '+fo.state+' hp '+hp})()"); ok('grab and knee',r.startswith('grab/held') and 'held' in r.split('after knees')[1],r)
    await g.shot('m_grab',1,hud=True)
    r=await g.E("(async()=>{const x=fo.x;__input.down('right');__input.down('grab');await fr(.05);__input.up('grab');await fr(.15);const s=fo.state;await fr(.6);__input.up('right');return s+' moved '+Math.round(fo.x-x)+' then '+fo.state})()"); ok('throw',r.startswith('thrown') and int(r.split('moved ')[1].split(' ')[0])>12,r)
    await g.E("(async()=>{await fr(1.6);0})()")
    # enemy grabs me, I break free
    r=await g.E("(async()=>{fo.ctl='ai';"+PUT.format(d=6)+"fo.dir='left';game.brawl.grab(fo);await fr(.05);const a=me.state;for(let k=0;k<6;k++){__input.down('x');await fr(.04);__input.up('x');await fr(.04)}return a+' -> '+me.state})()"); ok('enemy grabs, mash out',r.startswith('held') and not r.endswith('held'),r)
    r=await g.E("(async()=>{await fr(1);"+PUT.format(d=6)+"fo.dir='left';game.brawl.grab(fo);const s=[];for(let i=0;i<60;i++){await fr(1/30);s.push(me.state)}return [...new Set(s)].join(' ')+' hp '+(999-me.f.hp)})()"); ok('enemy throws me',r.find('thrown')>=0 and 'floor' in r,r)
    # enemy jump kicks by itself
    r=await g.E("(async()=>{let n=0;const o=game.brawl.jumpKick.bind(game.brawl);game.brawl.jumpKick=(b,v)=>{if(b===fo)n++;return o(b,v)};let g2=0;const og=game.brawl.grab.bind(game.brawl);game.brawl.grab=b=>{if(b===fo)g2++;return og(b)};for(let i=0;i<60;i++){me.f.hp=999;if(fo.state==='idle'||fo.state==='walk'){me.x=fo.x-26;me.y=fo.y}await fr(.5)}return n+' kicks, '+g2+' grabs'})()"); ok('enemies use them by themselves',int(r.split()[0])>0,r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
