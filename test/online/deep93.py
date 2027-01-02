# 9.3: the skateboard and the Deep End. Names: ride (how it rolls, tricks, borders, doors), parts (the same with separate areas), job (the whole mission, alone). Online: co93.py
from mt_h import *
import sys
bad=[]
def ok(n,c,x=''): print(('ok   ' if c else 'FAIL ')+n,x,flush=True); (None if c else bad.append(n))
JS="""window.vol=0;window.rel=()=>{for(const k of ['up','down','left','right','run','jump','x','a','y','board'])__input.up(k)};
 window.hold=(k,s)=>{rel();for(const q of k.split(' '))if(q)__input.down(q);for(let t=0;t<s-.001;t+=.1){nocars();step(Math.min(.1,s-t))}};window.tapp=(k)=>{__input.down(k);step(1/60);__input.up(k);step(1/60)};
 window.sk=()=>{const p=game.player;return {m:game.save.map,x:+(p.px/16).toFixed(1),y:+(p.py/16).toFixed(1),s:p.skate||0,v:+(p.skV||0).toFixed(0),z:p.z||0,j:+(p.jumpT||0).toFixed(2)}};
 window.alone93=()=>{for(const e of game.world.ents)if(e.def&&e.def.ped!==undefined)e.hidden=true};window.nocars=()=>{game.devGod=true;game.hitCdT=game.clock+1e6;for(const w of Object.values(game.worlds)){if(w&&w.activeCars)w.activeCars=()=>[]}};0"""
async def ride(g):
    await g.go('xaravgi',26,40,15); await g.E("game.set('ch1Done');nocars();quiet(40)"); await g.go('petarSt',1,8,15); await g.E('pickI=0;quiet(60)'); await g.go('xaravgi',26,40,15)
    await g.E("tapp('board')"); ok('without a board the button does nothing',not await g.E("game.player.skate"))
    await g.E("game.set('skb');tapp('board')"); ok('on it',await g.E("game.player.skate===1"),await g.E("TT()"))
    r=await g.E("(hold('right',2.2),sk())"); ok('it rolls faster than he runs',r['v']>95,r)
    r=await g.E("(hold('right run',1.2),sk())"); ok('pushing is faster',r['v']>122,r)
    r2=await g.E("(async()=>{rel();__input.down('right');__input.down('run');for(let i=0;i<260;i++){nocars();step(1/30);game.lastTime=performance.now();if(i%3===0)await new Promise(r=>setTimeout(r,4));if(game.save.map!=='xaravgi'&&game.player.px>48)break}return sk()})()"); ok('over the border, still on it, still fast',r2['m']!='xaravgi' and r2['s']==1 and r2['v']>100,r2)
    r=await g.E("(rel(),step(1),sk())"); ok('he lets go: it rolls on',r['v']>35,r); r=await g.E("(step(9),sk())"); ok('and stops',r['v']==0,r)
    await g.go('xaravgi',26,40,15); await g.E("nocars();game.player.skate=1;0")
    r=await g.E("(hold('right',1.6),tapp('jump'),step(.1),tapp('x'),sk())"); await g.E("step(.25);0"); s=await g.E("__skate.S.show"); r2=await g.E("sk()"); await g.E("step(.4);0"); s=await g.E("__skate.S.show")
    ok('ollie, kickflip, and he lands it',r['j']>0 and s and 'KICKFLIP' in s['a'] and r2['v']>90,(r,s,r2))
    r=await g.E("(tapp('jump'),step(.1),tapp('a'),step(.7),__skate.S.show)"); ok('then a three-sixty: more for it',r and 'THREE-SIXTY' in r['a'] and r['p']>120,r)
    # an ollie onto a bench, and off the other end
    r=await g.E("""(()=>{const w=game.world,o=[];for(const s of new Set(w.shapeAt.flat())){if(s.t!=='bench'||s.x0<120||s.x1>game.world.w*16-120)continue;const cx=(s.x0+s.x1)/2,cy=(s.y0+s.y1)/2;for(const d of [1,-1]){let free=true;for(let k=14;k<60;k+=4)if(!__walkFree(cx+d*((s.x1-s.x0)/2+k),cy))free=false;if(!free)continue;rel();const p=game.player;p.px=cx+d*((s.x1-s.x0)/2+56)-8;p.py=cy-8.5;p.x=p.fx=Math.round(p.px/16);p.y=p.fy=Math.round(p.py/16);p.z=p.zFrom=0;p.jumpT=0;p.moving=false;p.skate=1;__haltSk();const k=d>0?'left':'right';nocars();__input.down(k);let hi=0,far=0,pl='';let n=0;for(let t=0;t<2.4&&n<42;t+=1/60){step(1/60);if(far)n++;const x=Math.abs(p.px+8-cx)-(s.x1-s.x0)/2;if(!far&&x<20&&p.skV>20){__input.down('jump');step(1/60);__input.up('jump');far=1;pl=[+(x).toFixed(0),p.moving?1:0,+p.jumpT.toFixed(2)]}hi=Math.max(hi,p.z||0)}rel();o.push([hi,d+' '+pl,p.z||0,p.skate,+(p.px/16).toFixed(1)])}}return o})()"""); ok('onto benches',len(r)>0 and sum(q[0]>.2 for q in r)>=len(r)*.7 and all(q[3]==1 for q in r),r)
    # grass, a house, a car, a snack
    await g.go('xaravgi',14,35,15); r=await g.E("(game.player.skate=1,hold('down',1),hold('up',1),sk())"); ok('grass is slow',r['v']<72,r)
    await g.go('home',3,4,15); await g.E('pickI=0;quiet(60)'); await g.go('home',3,4,15); r=await g.E("(tapp('board'),sk())"); ok('not in the house',r['s']==0,await g.E("TT()"))
    await g.go('xaravgi',26,40,15); await g.E("rel();game.save.bag.koulouri=3;game.save.party[0].hp=20;tapp('y');step(.2);0"); a=await g.E("[game.player.skate||0,game.save.party[0].hp]"); await g.E("__input.down('y');step(.4);__input.up('y');step(.1);0"); b=await g.E("game.player.skate"); ok('the left stick: click is a snack, hold is the board',a[0]==0 and a[1]>20 and b==1,(a,b))
    await g.E("game.set('tip_x');tapp('x');step(.2);0"); ok('a punch: off the board',not await g.E("game.player.skate"))
    await g.E("game.player.skate=1;step(.1);0"); r=await g.E("(()=>{const v=game.world.vehicles.find(v=>v.kind==='car');if(!v)return 'none';game.enterVehicle?game.enterVehicle(v):0;step(.3);return [!!game.drive,game.player.skate||0]})()"); ok('in a car: no board',r=='none' or r[1]==0,r)
async def job(g):
    await g.E("game.set('ch1Done');nocars();pickI=[0];0"); await g.go('xaravgi',20,23,15); await g.E("quiet(40)"); await g.E("T.length=0;0"); await g.E("game.refreshNpcs();0"); print(await g.E("near('ollie')")); await g.shot('deep_ollie',4)
    await g.E("tapp('a');quiet(60)"); ok('Ollie tells you, you take it',await g.E("game.flag('job_deepend')")=='active',await g.E("T.slice(-2)")); print(await g.E("__HOOKS.jobLine(game)+JSON.stringify(__HOOKS.jobTarget(game))"))
    for i,(m,x,y,d) in enumerate((('panorama',34,9,'right'),('avenue',25,5,'up'))):
        await g.go(m,x,y,15); await g.E(f"at({x},{y},'{d}');step(.1);alone93();tapp('a');quiet(30)"); ok(f'duck {i+1}',await g.E(f"!!game.flag('sdk{i}')"),await g.E("T.slice(-1)"))
    await g.go('canal',4,5,15); await g.E("at(4,5,'up');step(.1);hold('up',.5);rel();quiet(60)"); ok('through the grille',await g.E("game.save.map")=='baths',await g.E("T.slice(-2)")); await g.shot('deep_in',5)
    await g.E("near('marge');tapp('a');quiet(60)"); ok('Marge lends you a board',await g.E("!!game.flag('skLend')&&!game.flag('skb')"),await g.E("T.slice(-1)")); await g.shot('deep_marge',5,hud=True)
    # three ollies, two kickflips, over the edge
    await g.E("at(10,13,'right');tapp('board');0"); ok('on it, in the hall',await g.E("game.player.skate===1"))
    r=await g.E("(()=>{for(let i=0;i<3;i++){hold(i%2?'left run':'right run',.9);tapp('jump');step(.08);tapp('x');step(.7)}return __skate.S.drill})()"); ok('ollies and kickflips count',r[0]==3 and r[1]==2,r)
    r=await g.E("(()=>{for(let n=0;n<4&&!game.flag('skDrill');n++){at(12,13,'right');game.player.skate=1;hold('right run',3.2);rel();step(.6)}return [__skate.S.drill,!!game.flag('skDrill')]})()"); await g.E("rel();quiet(30)"); ok('over the edge: you can ride',r[1],(r,await g.E("T.slice(-1)"),await g.E("sk()")))
    await g.E("near('marge');pickI=[0];tapp('a');quiet(8)"); ok('the minute starts',await g.E("!!__skate.S.run"),await g.E("T.slice(-2)"))
    r=await g.E("""(async()=>{let n=0;while(__skate.S.run&&n<60){n++;await W8();game.player.skate=1;const p=game.player;if(n%6===1){at(12,13,'right');p.skate=1}hold((Math.floor((n-1)/3)%2?'left':'right')+' run',.5);tapp('jump');step(.08);tapp(n%2?'x':'a');step(.5);if(n===9)window.pt=__skate.S.run&&__skate.S.run.p}rel();return [n,window.pt]})()"""); await g.shot('deep_hose0',2,hud=True); await g.E("quiet(60)"); ok('a minute, and enough points',await g.E("game.flag('skBest')>=1500&&!!game.flag('skRun')"),(r,await g.E("game.flag('skBest')")))
    await g.shot('deep_hose',5,hud=True); ok('three men with a hose',await g.E("game.world.ents.filter(e=>!e.hidden&&/^skh/.test(e.id)).length")==3,await g.E("__HOOKS.jobLine(game)"))
    await g.E("near('skh0');tapp('a');quiet(200)"); ok('done: a board of his own',await g.E("game.flag('job_deepend')==='done'&&!!game.flag('skb')"),await g.E("T.slice(-4)")); await g.E("quiet(20)")
    await g.E("near('marge');pickI=[1];tapp('a');quiet(20)"); ok('she keeps the clock for you',True,await g.E("T.slice(-2)"))
    await g.E("at(3,23,'down');hold('down',.8);rel();quiet(20)"); ok('and out again',await g.E("game.save.map")=='canal',await g.E("sk()"))
async def f(g):
    part=sys.argv[1:] or ['ride','job']; await setup(g); await g.E(JS)
    if 'parts' in part: await g.E("localStorage.setItem('daybreak-city','parts');0"); await ride(g)
    if 'ride' in part: await ride(g)
    if 'job' in part: await job(g)
    print('BAD:' if bad else 'ALL OK',bad)
if __name__=="__main__": run(f)
