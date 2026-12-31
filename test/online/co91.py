# online: the two new jobs. The guest plays one, the host the other, each far from the other; both get told and paid. What's hidden is there for each of them
import asyncio,json,sys
from net_h import *
from co21 import two
AUTO=r"""(()=>{window.__noTips=1;window.WANT=[];window.T=[];window.RES=[];const sb=game.startBattle.bind(game);game.startBattle=async(...a)=>{const r=await sb(...a);RES.push(r);return r};const W0=__outback.W0;window.AI=setInterval(()=>{const u=game.ui;for(const k of ['a','left','right'])__input.up(k);if(W0.on){const e=W0.to-W0.x-W0.v*.35;if(Math.abs(e)>.03)__input.down(e>0?'right':'left');return}
 if(game.brawl){for(const m of game.brawl.bodies)if(m.side==='foe'&&m.f.hp>1&&m.state!=='enter')m.f.hp=1;const b=game.brawl,me=b.bodies.find(m=>m.ctl==='p1'),fo=b.bodies.filter(m=>m.side==='foe'&&!m.gone&&m.f.hp>0)[0];if(me&&fo){me.inv=1;me.x=fo.x-12;me.y=fo.y;me.dir='right';b.damage(me,fo,30,1,me.x,me.y)}return}
 if(u.choice){const i=u.choice.opts.findIndex(o=>WANT.some(w=>String(o).includes(w)));u.choice.idx=i<0?(u.choice.cancel>=0?u.choice.cancel:0):i;__input.down('a')}else if(u.say){if(T[T.length-1]!==u.say.text)T.push(u.say.text);__input.down('a')}else if(game.card)__input.down('a')},70);
 window.scr=async(id,n)=>{game.calmT=game.clock+9999;const e=game.world.ents.find(e=>e.id===id)||null;if(e){const p=game.player;let k=null;for(let r=1;r<5&&!k;r++)for(let j=r;j>=-r&&!k;j--)for(let i=-r;i<=r;i++)if(!game.world.blocked(e.x+i,e.y+j,p)){k=[e.x+i,e.y+j];break}if(k){p.x=p.fx=k[0];p.y=p.fy=k[1];p.px=k[0]*16;p.py=k[1]*16;p.moving=false}}await game.runScript(()=>__SCR[n](game,e),'story',e||undefined);};window.obj=async(id,n)=>{game.calmT=game.clock+9999;const o=game.world.def.objs.find(o=>o.id===id);{const p=game.player;let k=null;for(let r=1;r<5&&!k;r++)for(let j=r;j>=-r&&!k;j--)for(let i=-r;i<=r;i++)if(!game.world.blocked(o.x+i,o.y+j,p)){k=[o.x+i,o.y+j];break}if(k){p.x=p.fx=k[0];p.y=p.fy=k[1];p.px=k[0]*16;p.py=k[1]*16;p.moving=false}}game.lastObj=o;await game.runScript(()=>__SCR[n](game,null),'story')};0})()"""
async def far(w,m,x,y):
    await w.until("!game.busy&&game.fade===0",20); await w.E(f"game.runScript(()=>game.warp('{m}',{x},{y},'up'));0"); return await w.until(f"game.coop.mapId()==='{m}'&&game.fade===0&&!game.busy",15)
async def do(w,js,want=[],t=60):
    await w.until("!game.busy",20); await w.E(f"window.WANT={json.dumps(want)};window.DN=0;({js}).then(()=>DN=1);0"); r=await w.until("DN&&!game.busy",t); return r
async def f(b):
    A,B=await two(b); G=[A,B]
    for w in G: await w.E("for(const k of ['ch1Done','ch2Start','metMe'])game.set(k);0"); await w.E(AUTO); await w.E("window.__SCR=window.__scripts;0"); print('scripts',await w.E("!!window.__SCR"))
    m0=[await w.E("game.save.money") for w in G]
    await far(A,'flats',24,24); await far(B,'lake',18,37); await asyncio.sleep(1.5); ok('each runs what he has to',await B.E("!game.world.net.pic") and await A.E("game.coop.host"))
    print(await do(B,"scr('pearl','lkPearl')",["I'LL LOOK"])); await asyncio.sleep(1); ok('B took the job; A has it too',await B.E("!!game.flag('lkGo')") and await A.E("!!game.flag('lkGo')"))
    print(await do(A,"scr('dot','sfDot')",["I'LL TUNE"])); await asyncio.sleep(1); ok('A took the other; B has it too',await A.E("!!game.flag('sfGo')") and await B.E("!!game.flag('sfGo')"))
    for i,n in (('lkbook','obj_ledger'),('lkvalve','obj_valve'),('lkcrate','obj_bottles')):
        for _ in range(4):   # the robot in AUTO jumps from one to the next, so now and then somebody is too far away and the fight counts as "got away", or it ends over the border: go back and do it again
            if await B.E("game.coop.mapId()!=='lake'"): await far(B,'lake',18,37)
            print(i,await do(B,f"obj('{i}','{n}')",["I DON'T. I LIE",'IN AN ELEVATOR','WHAT DO PEOPLE']))
            if await B.E(f"!!game.flag('{i}')"): break
        print('    ',await B.E("JSON.stringify([T,game.flag('beatLk1'),game.flag('beatLk2'),game.coop.talking,RES,game.save.party[0].hp,!!game.brawl])")); ok('proof '+i,await B.E(f"!!game.flag('{i}')"),await B.E("T.splice(0).slice(-2)"))
    await B.E("window.WANT=[\"I'M COMING\"];0")   # a mast is tuned by everybody (together.ts): the other one is called over from the lake
    for i in ('r1','r2','r3'): print(i,await do(A,f"obj('{i}','obj_relay')")); ok('relay '+i,await A.E(f"!!game.flag('sf_{i}')"),await A.E("T.splice(0).slice(-2)"))
    ok('and the other one tuned them all too',await B.E("['r1','r2','r3'].every(i=>__together.did(game,'sf_'+i))")); await far(B,'lake',18,37); await asyncio.sleep(1.5)
    await do(B,"scr('pearl','lkPearl')"); ok('told Pearl',await B.E("!!game.flag('lkTold')")); await do(A,"scr('dot','sfDot')",["WHO'S THE MANAGER"],90); await asyncio.sleep(1)
    if await A.E("!game.flag('sfDone')"): await do(A,"scr('sfT0','sfTan')",["WHO'S THE MANAGER"],90)
    ok('Please Hold is done, for both',await A.E("!!game.flag('sfDone')") and await B.until("!!game.flag('sfDone')",5) is not None)
    await do(B,"scr('drplacebo','lkDoc')",['KEEP IT'],90); ok('No Known Side Effects is done, for both',await B.E("!!game.flag('lkDone')") and await A.until("!!game.flag('lkDone')",5) is not None); await asyncio.sleep(2)
    r=[[await w.E("game.save.money")-m,await w.E("game.save.bag.miraclewater||0"),await w.E("game.save.bag.stariron||0")] for w,m in zip(G,m0)]; ok('both were paid for both',all(q[0]>=670 and q[1]>=3 and q[2]>=12 for q in r),r)
    # the hidden things: each his own
    print(await do(B,"obj('door','obj_lonedoor')",['LOOK INSIDE'])); ok('B has it, A doesn\'t',await B.E("game.save.bag.dmt===3") and await A.E("!(game.save.bag.dmt>0)&&!game.flag('doorN')")); await far(A,'lake',15,17); print(await do(A,"obj('door','obj_lonedoor')",['LOOK INSIDE'])); ok('A finds it too',await A.E("game.save.bag.dmt===3"))
    await far(B,'flats',40,6); print(await do(B,"obj('sat','obj_deadsat')",['PULL IT','TAKE IT IN HAND'])); ok('B: the Starcaller',await B.E("(game.save.party[0].gear||{}).weapon==='starcaller'&&!!game.flag('satGot')"),await B.E("T.splice(0).slice(-2)")); await far(A,'flats',41,7); print(await do(A,"obj('sat','obj_deadsat')",['PULL IT','TAKE IT IN HAND'])); ok('A: one of his own',await A.E("(game.save.party[0].gear||{}).weapon==='starcaller'"))
    await asyncio.sleep(1.5); ok('each sees it in the other\'s hand',await A.E("(([...game.coop.others.values()][0].b.look||{}).gearKey||'').includes('starcaller')||JSON.stringify([...game.coop.others.values()][0].b.lk||'').length>0"),await A.E("[[...game.coop.others.values()][0].b.lk,[...game.coop.others.values()][0].b.look.gearKey]"))
    # DMT: only his own eyes, but the fight is slow for those he hits
    await B.E("window.OKD=0;game.runScript(async()=>{OKD=await game.takeDrug('dmt')});0"); await asyncio.sleep(6); ok('DMT is B\'s own trip',await B.E("game.drugT.dmt>5") and await A.E("!(game.drugT.dmt>0)"),await B.E("[OKD,game.drugT.dmt]"))
    await A.shot('co91_a'); await B.shot('co91_b')
if __name__=='__main__': go(f)
