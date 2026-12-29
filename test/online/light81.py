# the light in every kind of moment: talks, cards, fights, trips, films, flying, rooms, morphs. light81.py <gfx>
import sys
from strip import *
gfx=sys.argv[1] if len(sys.argv)>1 else 'cine'
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); L=[]
    async def s(n):
        await g.shot(f'q_{n}_{gfx}',0.05,hud=True); L.append(n)
    async def dev(c,t=1.2): return await E(f"(async()=>{{const r=__dev.run(game,'{c}');await st({t});return r}})()")
    await g.go('xaravgi',21,20,13); await s('hud')
    await E("void game.runScript(()=>game.say('Listen up. This one matters.','Johnny'));st(1.5)"); await s('talk'); await E("(async()=>{tap('a',.05);await st(.3);tap('a',.05);await st(.6)})()")
    await E("window.PD=0;void game.runScript(async()=>{Object.assign(game.save.flags.met=game.save.flags.met||{},{marmito:true,gioni:true,giorgio:true,chelo:true,petar:true,drlove:true,giorgaras:true,ferip:true,arman:true});await (game.openPeople?game.openPeople():0);PD=1});st(1.5)"); await s('people'); await E("(async()=>{for(let i=0;i<8&&!PD;i++){tap('b',.05);await st(.4)}})()")
    await dev('fight 3',.1); await E("(async()=>{for(let i=0;i<40&&!game.brawl;i++)await st(.1);await st(1.6)})()"); await s('fight')
    await E("(async()=>{const b=game.brawl;if(b)for(const q of b.bodies)if(q.side==='foe'){q.f.hp=0;q.state='down'};await quiet(12)})()"); await E("(async()=>{for(let i=0;i<30&&(game.busy||game.brawl||game.ui.active);i++){tap('a',.05);await st(.3)}})()")
    for c,n in (('lsd','lsd'),('sober',''),('fly','fly'),('fly',''),('float','float'),('sober',''),('grow','grow'),('sober',''),('car','car')):
        r=await dev(c,3.2 if n=='fly' else 1.6); P(c+' '+str(r)); 
        if n: await s(n)
    await E("game.drive&&game.exitVehicle();st(1)")
    for m,x,y,h,n in (('sewers',8,8,12,'sewer'),('home',4,4,22,'homenight'),('xaravgi',21,20,18.5,'gold'),('avenue',22,12,21.5,'neon'),('xaravgi',29,30,7,'morning')):
        try: await g.go(m,x,y,h); await E("st(.6)"); await s(n)
        except Exception as e: P(n+' '+str(e)[:120])
    await E("window.FD=0;game.busy=true;__HOOKS.film(game,3).then(()=>FD=1);st(3)"); await s('film3a'); await E("st(5)"); await s('film3b')
    n=len(L); W,H=640,474; o=Image.new('RGB',(3*W,(n+2)//3*H))
    for i,k in enumerate(L): o.paste(Image.open(D+f'q_{k}_{gfx}.jpg').convert('RGB').resize((W,H)),(i%3*W,i//3*H))
    o.save(D+f'light_{gfx}.jpg',quality=88); P(L)
run(f,gfx=gfx)
