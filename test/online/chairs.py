# chairs: pick up on the street, swing, into a fight, knocked over, broken, dropped when hit
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    await g.E("window.fr=async s=>{for(let t=0;t<s;t+=1/30){step(1/30);await W8()}};0")
    await g.go('xaravgi',27,17,13)
    n=await g.E("(game.world.loose||[]).length"); print('chairs on the square',n)
    t=await g.E("(()=>{const o=game.world.def.objs.filter(o=>o.t==='terrace'||o.t==='cafetable');return o.map(q=>q.t+'@'+q.x+','+q.y).join(' ')})()"); print(t)
    c=await g.E("(()=>{const c=game.world.loose[0];return [c.x,c.y]})()"); print('chair 0 at',c)
    tx,ty=int(c[0]//16),int(c[1]//16)
    await g.E("for(const e of game.world.ents)if(e.def&&e.def.ped!==undefined)e.hidden=true;0")   # (a passer-by next to the chair: the button says Talk)
    r=await g.E(f"(async()=>{{const c=game.world.loose[0];let best=null;for(const [dx,dy,d] of [[0,1,'up'],[0,-1,'down'],[-1,0,'right'],[1,0,'left']]){{const x={tx}+dx,y={ty}+dy;if(!game.world.blocked(x,y,game.player)){{best=[x,y,d];break}}}}if(!best)return 'no spot';at(best[0],best[1],best[2]);game.player.faceA=Math.atan2(c.y-(game.player.py+8.5),c.x-(game.player.px+8));game.player.faceDir=game.player.dir;await fr(.3);const a=game.findAct();return a?a.verb:'none'}})()"); ok('hint: pick up',r=='Pick up',r)
    r=await g.E("(async()=>{game.findAct().run();await fr(.3);return !!game.player.heldChair+' '+(game.findAct()||{}).verb})()"); ok('carrying, then put down',r=='true Put down',r)
    await g.shot('ch_carry',8,hud=True)
    r=await g.E("(async()=>{void game.runScript(()=>game.startBattle([['thug',4],['thug',4]],undefined,0,[],{street:true}));for(let i=0;i<40&&!game.brawl;i++)await fr(.05);await fr(.3);const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1');return me.weapon.name})()"); ok('the chair comes into the fight',r=='Chair',r)
    r=await g.E("""(async()=>{const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1'),fo=b.bodies.filter(q=>q.side==='foe');me.f.hp=me.max=999;fo.forEach(q=>{q.f.hp=q.max=900;q.ctl='x'});const o=fo[0];const L=[];
      for(let k=0;k<4;k++){me.x=o.x-7;me.y=o.y;me.dir='right';me.state='idle';o.state='idle';o.inv=0;__input.down('x');await fr(.05);__input.up('x');await fr(.9);L.push(o.state+':'+me.weapon.name)}return L.join(' ')})()"""); ok('swinging: they go down, it breaks after 3','floor' in r and r.endswith('Fists'),r)
    await g.shot('ch_fight',2,hud=True)
    r=await g.E("""(async()=>{const b=game.brawl,me=b.bodies.find(q=>q.ctl==='p1'),fo=b.bodies.filter(q=>q.side==='foe')[1];fo.ctl='ai';const c=game.world.loose.find(q=>!q.held&&!q.gone);c.tip=0;fo.x=c.x;fo.y=c.y+4.5;fo.dir='down';let got=false,L=[];for(let i=0;i<120&&!got;i++){if(i%10==0){const sx=c.x<c.home[0]+0.1&&c.home[2]>0?-1:1;fo.x=c.x+sx*9;fo.y=c.y+4.5;fo.dir=sx<0?'right':'left';fo.state='idle';fo.reviveT=0}await fr(1/30);got=fo.weapon.name==='Chair';if(i%20==0)L.push(fo.state+' d'+Math.round(Math.hypot(fo.x-c.x,fo.y-4.5-c.y))+' '+fo.ai+' '+b.noProps)}fo.ctl='x';if(!got)return 'enemy never picked one '+L.join(' | ');o2=fo;me.x=fo.x-7;me.y=fo.y;me.dir='right';fo.state='idle';fo.inv=0;__input.down('x');await fr(.05);__input.up('x');await fr(.5);return fo.weapon.name+' chair held by '+(c.held?'someone':'nobody')+' tip '+c.tip})()"""); ok('enemy picks one up and drops it when hit',not r.startswith('Chair') and 'nobody' in r and 'never' not in r,r)
    r=await g.E("(()=>{const w=game.world,c=w.loose.find(q=>!q.held&&!q.gone);c.tip=0;return __tip(w,c.x,c.y,5,c.x-10,c.y)+' '+c.tip})()") if False else 'skip'
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
