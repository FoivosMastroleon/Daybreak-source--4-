# fair fights at any level: the leader (moved by the crew's AI, which never dodges) against gangs of his own level
from mt_h import *
SIM="""(async(L,team,gear,N)=>{const {makeFighter}=__data;let win=0,hp=0,T=0,sent=0;for(let n=0;n<N;n++){const g=game,p=g.player;const b=new __Brawl(g.world,{x:p.px+8-120,y:p.py+8-80},{},()=>{}, {w:416,h:320});b.free_=true;b.k3=0.62;b.gang=__levels.gangK(team.length);const me=makeFighter('rookie',L,'M');me.gear=gear;let me2=me;
 const a=b.addAlly(me,p.px+8,p.py+13,'ai','down');a.ctl='ai';b.queueFoes(team.map(([t,l])=>makeFighter(t,__levels.foeLevel(t,L+l,L))),3);let done=null;b.resolve=r=>{done=r};b.follow=()=>{};b.farT=0;let i=0;for(;i<60*150&&!done;i++){b.farT=0;b.update(1/60);if(i%600==0)await new Promise(r=>setTimeout(r))}
 if(done&&done.outcome==='win'){win++;hp+=me.hp/a.max}T+=i/60}return [Math.round(100*win/N),win?Math.round(100*hp/win):0,Math.round(T/N)]})"""
async def f(g):
    await setup(g); await g.go('stadium',25,20,15); await g.E("game.world.ents=game.world.ents.filter(e=>!e.def||!e.def.roam);game.world.cars=[];0")
    G={'0':"{outfit:'hoodie'}",'g':"{outfit:'leather',shoes:'boots',weapon:'knuckles'}"}
    print('level | team | win% | hp left% | seconds')
    for name,t in (('1 thug',[['thug',0]]),('2 mixed',[['thug',0],['pickpocket',0]]),('3 goons',[['goon',0]]*3),('boss chelo',[['chelo',3]]),('final gioni',[['gioni',4]])):
        for L in (5,20,50,100):
            r=await g.E(SIM+f"({L},{json.dumps(t)},{G['0' if L<20 else 'g']},14)"); print(f'{L:4} {name:12}',r,flush=True)
run(f)
