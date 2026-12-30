# online: the cloak on the mountain. Each player finds his own, everybody sees who wears what, a late look and a change arrive too
from co21 import two
from net_h import *
import net_h, asyncio
from co30 import clear
def ok(n,v,*a): net_h.ok(n,v,' | '.join(map(str,a)))
async def put(w,x,y,d='down'): await w.E(f"(()=>{{const p=game.player;p.x=p.fx={x};p.y=p.fy={y};p.px={x}*16;p.py={y}*16;p.dir='{d}';p.faceA=undefined;p.moving=false;p.z=p.zFrom=0}})()")
ST="JSON.stringify([!!game.flag('nightGot'),game.world.def.objs.find(o=>o.t==='nightpost').gone||false,game.save.party[0].gear&&(game.save.party[0].gear.skin||game.save.party[0].gear.cloak)||'',(game.save.gearBag||{}).nightcloak||0,(game.save.gearBag||{}).sk_ember||0])"
OTH="JSON.stringify([...game.coop.others.values()].map(q=>{const l=q.b&&q.b.look||{};return [l.skinId||'',l.cloak||'']}))"
async def take(w,downs):
    await w.E("(game.interact(),0)"); 
    for i in range(12):
        await asyncio.sleep(.7); c=await w.E("game.ui.choice?JSON.stringify(game.ui.choice.opts):''")
        if c and 'JUST THE CLOAK' in c:
            for _ in range(downs): await w.E("__input.down('down');0"); await asyncio.sleep(.12); await w.E("__input.up('down');0"); await asyncio.sleep(.25)
        await w.E("__input.down('a');0"); await asyncio.sleep(.12); await w.E("__input.up('a');0")
        if c and 'JUST THE CLOAK' in c: break
    await asyncio.sleep(1.5)
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("window.__noTips=1;game.set('ch1Done');0")
    await warp_all('mountain',12,48); await asyncio.sleep(2); await clear([A,B]); await put(A,4,5,'up'); await put(B,5,6,'up'); await asyncio.sleep(1)
    ok('the first one sees it',await A.E("(game.findAct()||{}).verb")=='Look')
    await take(A,0); a=await A.E(ST); b_=await B.E(ST); ok('he takes it and wears the armor',a=='[true,true,"sk_ember",1,0]',a); ok('it is still there for the other',b_=='[false,false,"",0,0]',b_)
    await asyncio.sleep(1.5); o=await B.E(OTH); ok('the other one sees the armor',o=='[["sk_ember",""]]',o)
    await put(A,8,10,'down'); await put(B,4,5,'up'); await asyncio.sleep(.6); await take(B,1); b_=await B.E(ST); ok('the second one takes his own: just the cloak',b_=='[true,true,"nightcloak",0,1]',b_); await asyncio.sleep(1.5); o=await A.E(OTH); ok('and the first one sees the cloak',o=='[["","nightcloak"]]',o)
    r=await A.E("[...game.r3d.insts.values()].filter(i=>i.k.cloak&&i.k.root.visible).length"); 
    await A.shot('co36_a',14); await B.shot('co36_b',14); r=await A.E("[...game.r3d.insts.values()].filter(i=>i.k.cloak&&i.k.root.visible).length"); ok('two cloaks on the screen',r==2,r)
    await A.E("delete game.save.party[0].gear.skin;0"); await asyncio.sleep(2); o=await B.E(OTH); ok('taken off: the other one sees that too',o=='[["",""]]',o)
if __name__=='__main__': go(f)
