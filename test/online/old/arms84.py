# close-ups of the special weapons, in the hand and on the back
import sys
from strip import *
tag=sys.argv[1]
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,14)
    await E("(()=>{const r=game.r3d,c=r.camera||null;const o=THREE_=>0;const u=r.cam.updateProjectionMatrix.bind(r.cam);r.cam.updateProjectionMatrix=()=>{if(window.FOV)r.cam.fov=window.FOV;u()};window.FOV=9;const pn=performance.now.bind(performance);window.OFF=0;performance.now=()=>pn()+OFF;window.pn=pn})()")
    from PIL import Image
    L=[]
    async def s(n,js):
        await E("(async()=>{"+js+";game.lastTime=performance.now()-40;game.frame(performance.now());await new Promise(r=>setTimeout(r,450));for(let i=0;i<14;i++){game.r3d.fx.step(.05)}})()"); await g.shot(f'a_{n}_{tag}',1,hud=True); L.append(n)
    await s('b1',"game.save.party[0].gear={weapon:'bigblunt'};game.player.dir='up';game.player.faceA=undefined;await st(.3)")
    await s('b2',"game.save.party[0].gear={weapon:'sceptre'};await st(.2)")
    for w,n in (('bigblunt',1),('sceptre',9)):
        await E("(async()=>{game.save.party[0].gear={weapon:'%s'};void game.runScript(()=>game.startBattle([['thug',5]],undefined,0,[],{street:true}));for(let i=0;i<50&&!game.brawl;i++)await st(.1);await st(.5);const B=game.brawl;window.me=B.bodies.find(q=>q.ctl==='p1');for(const q of B.bodies)if(q.side==='foe'){q.cd=99;q.x=me.x+60}})()"%w)
        for i in range(n): await s(f'{w}{i}',f"window.__shape={i};me.dir='right';me.ang=0.5;me.state='idle';for(const q of game.brawl.bodies)if(q.side==='foe'){{q.cd=99;q.state='idle';q.x=me.x+60}}")
        await E("(async()=>{for(const q of game.brawl.bodies)if(q.side==='foe'){q.f.hp=0;q.state='down';q.t=0};for(let i=0;i<30&&(game.brawl||game.busy||game.ui.active);i++){if(game.ui.active)tap('a',.04);await st(.3)}})()")
    P(L)
    W=500;C=4;o=Image.new('RGB',(C*W,(len(L)+C-1)//C*W))
    for i,k in enumerate(L):
        im=Image.open(D+f'a_{k}_{tag}.jpg').convert('RGB'); w,h=im.size; q=int(h*.62); im=im.crop((w//2-q//2,h//2-q//2-int(h*.05),w//2+q//2,h//2+q//2-int(h*.05))).resize((W,W)); o.paste(im,(i%C*W,i//C*W))
    o.save(D+'uz.jpg',quality=88)
run(f)
