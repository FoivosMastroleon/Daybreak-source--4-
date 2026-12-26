# controllers: other button orders, one that reconnects, one that shows up twice, a real second one, the set-up screen
from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    await g.E("""window.PADS=[];navigator.getGamepads=()=>PADS;window.mk=(index,o={})=>({index,id:o.id||'USB Gamepad (Vendor: 0079 Product: 0006)',mapping:o.mapping??'',connected:true,B:Array(o.n||12).fill(0),get buttons(){return this.B.map(v=>({pressed:!!v}))},axes:o.axes||[0,0,0,0,0,0,0,0,0,3.2857]});
      window.STD={id:'Xbox 360 Controller (XInput STANDARD GAMEPAD)',mapping:'standard',n:17,axes:[0,0,0,0]};window.fr=async s=>{for(let t=0;t<s;t+=1/30){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,33))}};window.pr=async(p,i,s=.08)=>{for(const q of [].concat(p))q.B[i]=1;await fr(s);for(const q of [].concat(p))q.B[i]=0;await fr(.06)};
      window.RR=game.render;game.render=()=>{};window.sp=(x=20,y=20)=>{const p=game.player;p.x=x;p.y=y;p.px=x*16;p.py=y*16;p.moving=false;p.jumpT=0;p.punchT=0;p.rollT=0;p.z=0;p.dir='right'};0""")
    async def fresh(js): await g.E("(async()=>{PADS=[];await fr(.1);0})()"); await g.go('xaravgi',22,20,13); await g.E("game.ui.say=game.ui.choice=null;game.busy=false;game.set('solo',true);sp();"+js+";0"); await g.E("fr(.2)")
    Q="[game.player.jumpT>0,game.player.punchT>0,game.player.rollT>0].join()"
    async def act(p,i): return await g.E(f"(async()=>{{sp();let j=0,h=0,r=0;{p}.B[{i}]=1;for(let k=0;k<9;k++){{if(k==2){p}.B[{i}]=0;await fr(.034);j|=game.player.jumpT>0;h|=game.player.punchT>0;r|=game.player.rollT>0}}await fr(.8);return [j&&'jump',h&&'punch',r&&'dodge'].filter(Boolean).join()}})()")
    async def mv(p,a,v): return await g.E(f"(async()=>{{sp();const x=game.player.px,y=game.player.py;{p}.axes[{a}]={v};await fr(.5);{p}.axes[{a}]={{0:0,1:0,9:3.2857}}[{a}];await fr(.1);return [Math.round(game.player.px-x),Math.round(game.player.py-y)]}})()")
    # his controller
    await fresh("PADS=[window.p=mk(0)]")
    for i,w in ((0,'punch'),(1,'jump'),(2,'dodge')): r=await act('p',i); ok(f'other order, button {i}: {w}',r==w,r)
    for v,w in ((-1,'up'),(-.4286,'right'),(.1429,'down'),(.7143,'left')): d=await mv('p',9,v); ok('arrow '+w,{'up':d[1]<-5 and not d[0],'down':d[1]>5 and not d[0],'left':d[0]<-5 and not d[1],'right':d[0]>5 and not d[1]}[w],d)
    d=await mv('p',0,1); ok('stick',d[0]>5,d)
    d=await g.E("(async()=>{sp();const x=game.player.px;p.axes[9]=0;await fr(.4);p.axes[9]=3.2857;return game.player.px-x+Math.abs(game.player.py-320)})()"); ok('an axis that has not reported yet is nothing',d==0,d)
    await fresh("PADS=[window.p=mk(0,STD)]")
    for i,w in ((2,'punch'),(0,'jump'),(1,'dodge')): r=await act('p',i); ok(f'xbox, button {i}: {w}',r==w,r)
    # it changes its mode / drops and comes back
    r=await g.E("(async()=>{p.axes=[1,0,0,0];p.B[1]=1;await fr(.2);PADS=[null,window.q=mk(1)];await fr(.2);sp();const x=game.player.px;await fr(.4);const m=game.player.px-x;await pr(q,9);await fr(.3);return [m,!!game.pause,game.ui.toasts.map(t=>t.text||t).join(),!!game.__p2,document.body.className].join('|')})()"); ok('reconnected: nothing stuck, Start is the menu, no Tank',r.startswith('0|true|') and 'PLAYER 2' not in r,r)
    await g.E("(async()=>{await pr(q,2);await fr(.4);0})()"); r=await act('q',1); ok('and it still plays',r=='jump',r)
    # only controller, both sticks, nobody at the keyboard
    tm="game.ui.toasts.map(t=>JSON.stringify(t)).join()"
    r=await g.E("(async()=>{game.ui.toasts=[];q.B[10]=q.B[11]=1;await fr(.8);q.B[10]=q.B[11]=0;await fr(.1);return "+tm+"})()"); ok('the only controller is not taken away','SECOND CONTROLLER' in r,r[:160]); r=await act('q',0); ok('it still plays',r=='punch',r)
    # shows up twice
    await fresh("PADS=[window.p=mk(0,STD),window.q=mk(1)]")
    r=await g.E("(async()=>{game.ui.toasts=[];for(let k=0;k<4;k++){p.B[0]=1;q.B[1]=1;await fr(.07);p.B[0]=0;q.B[1]=0;await fr(.9)}p.B[9]=1;q.B[9]=1;await fr(.1);p.B[9]=q.B[9]=0;await fr(.3);const s=!!game.pause+'|'+"+tm+";p.B[1]=1;q.B[2]=1;await fr(.1);p.B[1]=q.B[2]=0;await fr(.4);return s})()"); ok('one that shows up twice: no Tank',r.startswith('true') and 'PLAYER 2' not in r,r[:160])
    r=await g.E("(async()=>{sp();let j=0,h=0,r=0;p.B[2]=1;q.B[0]=1;for(let k=0;k<9;k++){if(k==2){p.B[2]=q.B[0]=0}await fr(.034);j|=game.player.jumpT>0;h|=game.player.punchT>0;r|=game.player.rollT>0}await fr(.8);return [j&&'jump',h&&'punch',r&&'dodge'].filter(Boolean).join()})()"); ok('and one press does one thing',r=='punch',r)
    # a real second controller
    await fresh("PADS=[window.p=mk(0,STD),window.q=mk(1)]")
    r=await g.E("(async()=>{game.ui.toasts=[];await pr(p,2);await fr(.7);await pr(q,9);await fr(.4);const s="+tm+";const X=game.player.px;q.axes[0]=1;await fr(.5);q.axes[0]=0;return [s.includes('PLAYER 2 JOINED'),!!game.pause,game.player.px-X].join()})()"); ok('second controller: Tank joins, you stay',r=='true,false,0',r)
    r=await act('p',0); ok('yours still plays',r=='jump',r); r=await g.E("(async()=>{game.ui.toasts=[];PADS=[p];await fr(.3);return "+tm+"})()"); ok('his is unplugged: Tank goes back to following','PLAYER 2 LEFT' in r,r[:100])
    F="""void game.runScript(()=>game.startBattle([['thug',3]],undefined,0,[],{street:true}));await fr(.6);game.brawl.bodies.forEach(b=>{if(b.side==='foe'){b.f.hp=9999;b.max=9999}});const b2=game.brawl.bodies.find(b=>b.ctl==='p2'),b1=game.brawl.bodies.find(b=>b.ctl==='p1');const jump=async(pad,i)=>{let a=0,b=0;pad.B[i]=1;for(let k=0;k<8;k++){if(k==2)pad.B[i]=0;await fr(.034);a|=b1.jumpT>0;b|=b2&&b2.jumpT>0}await fr(.8);return (a?'me':'')+(b?'tank':'')}"""
    END="game.brawl.outcome='win';game.brawl.endT=0;await fr(2);"
    await fresh("PADS=[window.p=mk(0,STD),window.q=mk(1)]"); r=await g.E("(async()=>{await pr(p,2);await fr(.7);await pr(q,9);await fr(.4);"+F+";const o=[await jump(p,0),await jump(q,1)];game.brawl=null;game.scene='world';game.busy=false;return o.join()})()"); ok('fight: your controller is you, his is Tank',r=='me,tank',r)
    await fresh("PADS=[window.p=mk(0)];__pads.kbAt=performance.now()/1000"); r=await g.E("(async()=>{game.ui.toasts=[];p.B[10]=p.B[11]=1;await fr(.8);p.B[10]=p.B[11]=0;await fr(.2);sp();const x=game.player.px;p.axes[9]=-.4286;await fr(.5);p.axes[9]=3.2857;await fr(.1);const o=[__pads.p2===0,Math.round(game.player.px-x)>5];"+F+";o.push(await jump(p,1));game.brawl=null;game.scene='world';game.busy=false;await fr(.2);sp();let j=0;p.B[1]=1;for(let k=0;k<6;k++){if(k==2)p.B[1]=0;await fr(.034);j|=game.player.jumpT>0}o.push(!!j);return o.join()})()"); ok('one controller and Tank: it still walks for you, in fights it is Tank, then you again',r=='true,true,tank,true',r)
    # the set-up screen: A=5 B=4 X=3 Y=2, arrows on two axes
    await fresh("PADS=[window.p=mk(0,{id:'Odd Pad (1234)',n:14,axes:[0,0,0,0,0,0]})]")
    r=await g.E("""(async()=>{await fr(.1);__input.down('start');await fr(.1);__input.up('start');await fr(.2);game.pause.go('controls');game.pause.idx.controls=3;await fr(.1);__input.down('a');await fr(.1);__input.up('a');await fr(.3);const S=__pads.setup;if(!S)return 'no setup';const go=async(i)=>{await fr(.4);p.B[i]=1;await fr(.1);p.B[i]=0;await fr(.1)};for(const i of [5,4,3,2,6,7,8,9,10])await go(i);
      for(const [a,v] of [[5,-1],[5,1],[4,-1],[4,1]]){await fr(.4);p.axes[a]=v;await fr(.1);p.axes[a]=0;await fr(.1)}window.SHOT=1;await go(11);await go(12);const o=S.over;await fr(.3);await pr(p,0);await fr(.2);return o+'|'+!!__pads.setup+'|'+localStorage.getItem('xaravgi-pads')})()"""); ok('set up',r.startswith('Saved') and '|false|' in r,r[:420])
    await g.E("(async()=>{game.pause&&game.pause.close();await fr(.4);0})()"); r=await act('p',5); ok('own order: jump',r=='jump',r); r=await act('p',3); ok('own order: punch',r=='punch',r); d=await mv('p',0,0); d=await g.E("(async()=>{sp();const x=game.player.px;p.axes[4]=-1;await fr(.5);p.axes[4]=0;await fr(.1);return Math.round(game.player.px-x)})()"); ok('own order: arrow left',d<-5,d)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
