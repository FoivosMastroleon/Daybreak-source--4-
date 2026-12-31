# fights measured: 1, 2 and 3 fighters of the same level, played by the computer
import sys; from h import *
C="game.busy=false;game.ui.say=game.ui.choice=game.ui.obj=null;game.save.wanted=0;game.pendingIntro=null;"
J="""window.bal=async(team,lvl,n,hp,seats,pc,reps)=>{const R=[];for(let r=0;r<reps;r++){game.save.party=[game.save.party[0]];const f=game.save.party[0];f.level=lvl;f.hp=9999;game.scene='world';game.busy=false;game.brawl=null;game.loadMap('xaravgi',22,24,'down');game.save.respect=0;
 let done=null;const mk=()=>{const o=JSON.parse(JSON.stringify(f));return o};void game.startBattle(team,'TEST',0,[],{}).then(x=>done=x);await 0;for(let i=0;i<40&&!game.brawl;i++){step(.05,1/30);await 0}
 const b=game.brawl;const me=b.bodies.find(q=>q.ctl==='p1');me.ctl='ai';for(let i=1;i<n;i++){const q=b.addAlly(mk(),me.x+(i*14-20),me.y+8,'ai','down');q.max=me.max;}
 for(const q of b.bodies)if(q.side==='ally')q.f.hp=q.max;b.bag={};b.constructor.tough=[1,1,hp,hp];b.constructor.pace=[1,1,1,1];if(n>1){b.players=1;b.crowd(n);b.players=seats-1}else b.players=1;b.constructor.pace=[1,pc,pc,pc];
 const al=b.bodies.filter(q=>q.side==='ally');let t=0,min=1,downs=0;const was=new Map(al.map(q=>[q,q.f.hp]));let dmg=0;while(!done&&game.brawl===b&&b.endT<0&&t<150){step(.1,1/30);t+=.1;await 0;for(const q of al){const d=was.get(q)-q.f.hp;if(d>0)dmg+=d;if(q.f.hp<=0&&was.get(q)>0)downs++;was.set(q,q.f.hp)}}
 R.push([b.outcome||'time',t,dmg/me.max/n,downs]);b.outcome=b.outcome||'win';game.brawl=null;game.scene='world';game.busy=false}
 const w=R.filter(x=>x[0]==='win').length,a=i=>R.reduce((s,x)=>s+x[i],0)/R.length;return [Math.round(100*w/R.length)+'%',a(1).toFixed(1)+'s','hurt '+a(2).toFixed(2),'downs '+a(3).toFixed(1)].join('  ')};0"""
TE=[([['junkie',6],['junkie',6],['hooligan',6]],8,'3 street kids'),([['goon',12],['goon',12],['hooligan',12],['thug',12]],12,'4 goons'),([['gunman',14],['goon',14],['goon',14]],14,'gun + 2')]
async def f(g):
    await g.go('home',1,5,10,js=C); await g.E(J); A=await g.E("1"); reps=int(sys.argv[1]) if len(sys.argv)>1 else 8
    for team,l,name in TE:
        print('==',name,'level',l)
        for n,hp,seats,pc in ((1,1,2,1),(2,1.35,2,1),(2,1.7,3,1.3),(2,1.9,3,1.6),(3,1.7,2,1),(3,2.3,4,1.6),(3,2.6,4,2.2)):
            print(n,'fighters  hp x',hp,' attackers',seats,' pace',pc,' ',await g.E(f"bal({json.dumps(team)},{l},{n},{hp},{seats},{pc},{reps})"),flush=True)
run(f)
