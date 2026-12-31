from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
J="""window.W8=()=>new Promise(r=>setTimeout(r,0));
// a simple player: walk to the nearest foe and hit; or run away in one direction
window.bot=async(mode,max)=>{let t=0,mx=0,sum=0,n=0;const K=['up','down','left','right'];const off=()=>K.concat(['run']).forEach(k=>__input.up(k));let last=null,far=0;while(t<max&&game.scene==='brawl'){const b=game.brawl;const me=b.bodies.find(q=>q.ctl==='p1');const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.state!=='down').sort((a,c)=>Math.hypot(a.x-me.x,a.y-me.y)-Math.hypot(c.x-me.x,c.y-me.y))[0];off();if(f){const s=mode==='run'?-1:1,dx=(f.x-me.x)*s,dy=(f.y-me.y)*s;if(mode==='run')__input.down('run');if(Math.abs(dx)>4)__input.down(dx>0?'right':'left');if(Math.abs(dy)>3)__input.down(dy>0?'down':'up');}const a=performance.now();if(mode==='fight'&&f&&Math.hypot(f.x-me.x,f.y-me.y)<13)tap('a',.03);step(1/30);const e=performance.now()-a;mx=Math.max(mx,e);sum+=e;n++;t+=1/30;if(n%10==0)await W8();if(last&&Math.hypot(me.x-last[0],me.y-last[1])>14)far++;last=[me.x,me.y]}off();for(let i=0;i<25;i++){step(.1);await W8()}return {t:+t.toFixed(1),scene:game.scene,avg:+(sum/n).toFixed(1),max:+mx.toFixed(0),jumps:far}};0"""
async def f(g):
    await g.go('xaravgi',18,22,12,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    # punch each kind of person
    print(await g.E("""(async()=>{const out=[];const toasts=[];const ot=game.ui.toast.bind(game.ui);game.ui.toast=t=>{toasts.push(t);ot(t)};
      for(let k=0;k<26;k++){game.save.time=12*60+(k%2)*600;game.loadMap(['xaravgi','avenue','panorama'][k%3],[18,22,30][k%3],[22,18,20][k%3],'down');game.save.party[0].hp=84;game.save.wanted=0;game.busy=false;game.ui.say=game.ui.choice=null;const w=game.world,p=game.player;const e=w.ents.filter(e=>e.def&&e.def.ped!==undefined&&!e.hidden&&!e.seat)[k%4];if(!e){out.push('nobody');continue}
        p.px=e.px-13;p.py=e.py;p.x=Math.round(p.px/16);p.y=e.y;p.dir='right';p.faceA=0;p.faceDir='right';const c0=toasts.length;const name=e.def.name;for(let h=0;h<4&&game.scene==='world';h++){p.px=e.px-13;p.py=e.py;p.faceA=0;p.faceDir=p.dir='right';tap('x',.05);for(let i=0;i<8;i++){step(.05);await W8()}}for(let i=0;i<14&&game.scene!=='brawl';i++){step(.1);await W8()}
        let r='';if(game.scene==='brawl'){const n=game.brawl.bodies.filter(b=>b.side==='foe').length;const m=k%3===2?'run':'fight';r=m+' vs '+n+' '+JSON.stringify(await bot(m,45))}
        out.push(name+' mood '+e.mood+' down '+(e.downT||0).toFixed(1)+' wanted '+game.wanted.toFixed(2)+' '+r+' | '+toasts.slice(c0).join(', '))}
      return out.join('\\n')})()"""))
run(f)
