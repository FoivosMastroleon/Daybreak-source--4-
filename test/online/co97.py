# (solo, net, old) clothes: pants, the helmet, hat + backpack. Old saves, every pair of things together, the shop, and what a friend sees
from net_h import *
import sys
from co21 import two, go_to
START="(async()=>{game.scene='world';game.busy=false;for(const k of ['ch1Done','ch2Start','tip_card'])game.set(k);game.loadMap('xaravgi',22,20,'down');game.fade=0;0})()"
async def solo(b):
    w=await game(b,'solo'); await w.until("!!game.ui.choice",20); await w.E("window.__noTips=1;game.ui.choice=null;game.clean&&game.clean();game.debugStart?game.debugStart():0;0"); await w.E(START); await asyncio.sleep(1); await w.E(SKIP)
    # an old save: the hat in the accessory slot (with its upgrade and enchantment), the helmet as a jacket, and somebody of the crew with the backpack
    r=await w.E("""(()=>{game.addTamaloo();const [a,t]=game.save.party;game.save.gearBag={};a.gear={weapon:'knife',outfit:'helmet',acc:'bucket',eyes:'rave'};a.gearLv={acc:2,outfit:3};a.ench={bucket:{x:1}};t.gear={acc:'backpack',outfit:'jersey'};t.gearLv={};const before=__data.gearStats(a);game.migrate();const g1=JSON.stringify([a.gear,a.gearLv,a.ench,t.gear,game.save.gearBag]);const after=__data.gearStats(a);game.migrate();
      const g2=JSON.stringify([a.gear,a.gearLv,a.ench,t.gear,game.save.gearBag]);return {a:a.gear,lv:a.gearLv,t:t.gear,bag:game.save.gearBag,ench:a.ench,same:g1===g2,st:[before.atk,before.def,before.spd,after.atk,after.def,after.spd]}})()""")
    A=r['a']; ok('old save: one of the two hats stays on, the other is in the bag',A.get('head') in('helmet','bucket') and 'acc' not in A and (r['bag'].get('bucket') or r['bag'].get('helmet'))==1 and 'outfit' not in A,r)
    ok('the backpack went to the back',r['t'].get('back')=='backpack' and r['t'].get('outfit')=='jersey',r['t']); ok('the rest did not move, twice does nothing more',A['weapon']=='knife' and A['eyes']=='rave' and r['same'])
    r=await w.E("""(()=>{const a=game.save.party[0];game.save.gearBag={};a.gear={outfit:'bomber',acc:'bucket'};a.gearLv={acc:2,outfit:1};const s=()=>{const q=__data.gearStats(a);return [q.atk,q.def,q.spd].join()};const b=s();game.migrate();return [b,s(),a.gear,a.gearLv]})()"""); ok('an upgraded hat is as good as before',r[0]==r[1] and r[2]=={'outfit':'bomber','head':'bucket'} and r[3]=={'head':2,'outfit':1},r)
    # wear each thing with everything else on: nothing else goes
    r=await w.E("""(()=>{const D=__data,a=game.save.party[0],by={};for(const k in D.GEAR)(by[D.GEAR[k].slot]=by[D.GEAR[k].slot]||[]).push(k);const base={head:'bucket',outfit:'bomber',pants:'jeans',shoes:'boots',acc:'goldchain',back:'backpack',eyes:'aviators',face:'bandana'},bad=[];
      for(const s in by)for(const id of by[s]){if(s==='weapon'||s==='skin')continue;const L=game.dress({...base,[s]:id},0),want={...base,[s]:id};for(const [k,q] of [['outfit','outfit'],['headwear','head'],['back','back'],['legs','pants'],['acc','acc'],['eyes','eyes'],['fitem','face'],['gshoes','shoes'],['cloak','cloak']])if((L[k]||'')!==(want[q]||''))bad.push([id,k])}
      const old=game.dress({outfit:'helmet',acc:'backpack'},0);return {bad,old:[old.headwear,old.back,old.outfit],n:by.pants.length}})()"""); ok('every piece only changes its own place',not r['bad'],r['bad']); ok('old clothes of a friend are drawn in the right place',r['old']==['helmet','backpack',''],r['old']); ok('ten pants and shorts',r['n']==10)
    # the shop of Tess, then the menu
    await w.E("""(()=>{window.__pick=[];window.__saw=[];game.save.money=9000;game.save.party.length=1;const a=game.save.party[0];a.gear={head:'bucket',back:'backpack',outfit:'bomber'};a.gearLv={};a.level=20;game.save.gearBag={helmet:1};game.say=async()=>{};window.__c0=game.ui.choose.bind(game.ui);game.ui.choose=async(o,x)=>{__saw.push(o.join('|'));const k=__pick.length?__pick.shift():null,i=k===null?-1:o.findIndex(q=>q.includes(k));return i<0?(x&&x.cancel!==undefined?x.cancel:o.length-1):i};0})()""")
    n=await w.E("Object.keys(__SCRIPTS).filter(k=>/PANTS AND SHORTS/.test(__SCRIPTS[k].toString()))"); ok('Tess has them',len(n)==1,n)
    r=await w.E(f"(async()=>{{for(const id of ['Baggy Jeans','Court Shorts']){{__pick=['PANTS AND SHORTS',id,'WEAR IT'];await __SCRIPTS['{n[0]}'](game,null)}}return [game.save.gearBag,game.save.party[0].gear,__saw.slice(-6)]}})()"); have={**r[0],**{v:1 for v in r[1].values()}}
    ok('bought',have.get('jeans') and have.get('hoops'),r); ok('put on in the shop: hat and backpack stay on',r[1].get('pants')=='hoops' and r[1].get('head')=='bucket' and r[1].get('back')=='backpack' and r[1].get('outfit')=='bomber',r[1])
    r=await w.E("(async()=>{const f=game.save.party[0];__pick=['PANTS:','Court Shorts'];await game.equipMenu(f);const a={...f.gear};__pick=['HEAD:','Racing Helmet'];await game.equipMenu(f);return [a,{...f.gear},game.save.gearBag]})()")
    ok('the menu: PANTS',r[0].get('pants')=='hoops',r[0]); ok('the helmet takes the place of the hat and of nothing else',r[1]=={**r[0],'head':'helmet'} and r[2].get('bucket')==1,r)
    # save, open again
    r=await w.E("(()=>{const s=JSON.parse(JSON.stringify(game.save));game.save=s;game.migrate();return s.party[0].gear})()"); ok('and after loading it is the same',r.get('head')=='helmet' and r.get('pants')=='hoops' and r.get('back')=='backpack',r)
    # real screens
    await w.E("game.ui.choose=__c0;game.save.party[0].gear={weapon:'knife',head:'bucket',outfit:'jersey',pants:'utility',shoes:'sneakers',acc:'goldchain',back:'backpack',eyes:'aviators',face:'bandana',cloak:'nightcloak'};const B=game.save.gearBag;for(const k in __data.GEAR)B[k]=1;0")
    await w.shot('co97_street',4); await w.E("void game.equipMenu(game.save.party[0]);0"); await asyncio.sleep(.4); await w.shot('co97_menu',3); await w.E("game.ui.choice=null;0"); await w.pg.close()
LOOK="(()=>{const o=[];for(const q of game.coop.others.values()){const L=q.b.look;if(L&&L.gearKey!==undefined)o.push([L.outfit,L.headwear,L.back,L.legs,L.acc,L.eyes])}return o})()"
async def net(b):
    A,B=await two(b)
    for w in(A,B): await w.E("window.__noTips=1;0")
    await go_to([A,B],'xaravgi',22,20); await asyncio.sleep(1.5)
    async def sees(w,want): return await w.until(f"JSON.stringify({LOOK})==='{json.dumps([want],separators=(',',':'))}'",8)
    async def wear(w,g): await w.E(f"(()=>{{const f=game.save.party[0];f.gear={json.dumps(g)};0}})()")
    host=await A.E('game.coop.host'); print('host','Ann' if host else 'Bob')
    await wear(A,{'outfit':'jersey','head':'bucket','back':'backpack','pants':'hoops'}); await wear(B,{'outfit':'bomber','head':'helmet','back':'backpack','pants':'plaids','acc':'goldchain','eyes':'aviators'})
    ok('Bob sees hat, backpack and shorts on Ann',await sees(B,['jersey','bucket','backpack','hoops','','']) is not None,await B.E(LOOK)); ok('Ann sees the helmet and all the rest on Bob',await sees(A,['bomber','helmet','backpack','plaids','goldchain','aviators']) is not None,await A.E(LOOK))
    await A.shot('co97_ann',4); await B.shot('co97_bob',4)
    await wear(B,{'outfit':'bomber','back':'backpack','pants':'boardies'}); ok('Bob takes the helmet off: Ann sees only that change',await sees(A,['bomber','','backpack','boardies','','']) is not None,await A.E(LOOK))
    r=[await w.E("game.save.party[0].gear") for w in(A,B)]; await asyncio.sleep(2); ok('nobody lost or swapped clothes',[await w.E("game.save.party[0].gear") for w in(A,B)]==r and r[0]!=r[1],r)
async def oldcamp(b):
    """a campaign of before 9.0.5 on both PCs, opened again: the clothes of both move, and both PCs agree about it"""
    from co17 import dump, openl
    A,B=await two(b); wear=lambda w,g: w.E(f"(()=>{{const f=game.save.party[0];f.gear={json.dumps(g)};f.gearLv={{acc:2}};0}})()"); CAMP="(()=>{const P=game.coop.s.camp.players,o={};for(const k in P)o[P[k].name||k]=[P[k].party[0].gear,P[k].party[0].gearLv,P[k].gearBag];return JSON.stringify(Object.keys(o).sort().map(k=>o[k]))})()"
    await wear(A,{'outfit':'jersey','acc':'backpack'}); await wear(B,{'acc':'bucket','outfit':'helmet'}); await A.until(f"{CAMP}.includes('helmet')",10); await B.until(f"{CAMP}.includes('backpack')",10); await asyncio.sleep(4)
    st=[await dump(w) for w in(A,B)]; ok('the old campaign is on both disks',all('"outfit":"helmet"' in str(list(q.values())) or 'helmet' in str(q) for q in st))
    for w in(A,B): await w.pg.close(); await w.c.close()
    A,B=await asyncio.gather(*[game(b,n+'2',store=q) for n,q in zip(('Ann','Bob'),st)]); await asyncio.gather(openl(A),openl(B)); await click(A,'Continue'); await asyncio.sleep(.5); R="document.querySelectorAll('#coop textarea[readonly]').length"; await A.until(R+">0",15); inv=await A.pg.locator('#coop textarea[readonly]').first.input_value()
    await click(B,'Continue'); await B.until("document.querySelector('#coop textarea[placeholder=\"Paste the invite\"]')",15); await B.pg.locator('#coop textarea[placeholder="Paste the invite"]').fill(inv); await B.until(R+"===2",15); await A.pg.locator('#coop textarea[placeholder="Paste the answer"]').fill(await B.pg.locator('#coop textarea[readonly]').nth(1).input_value())
    await asyncio.gather(*[w.until("!!game.coop&&!game.coop.stopped",30) for w in(A,B)]); await asyncio.sleep(2); g=[await w.E("game.save.party[0].gear") for w in(A,B)]
    ok('the clothes of both moved',g[0].get('back')=='backpack' and g[0].get('outfit')=='jersey' and g[1].get('head')=='helmet' and 'outfit' not in g[1] and 'acc' not in g[1] and await B.E("game.save.gearBag.bucket")>=1,g); c=[json.loads(await w.E(CAMP)) for w in(A,B)]; ok('both PCs say the same',c[0]==c[1],c)
async def f(b):
    a=sys.argv[1:]; L=[]
    if not a or 'solo' in a: L+=[solo(b)]
    if not a or 'net' in a: L+=[net(b)]
    if not a or 'old' in a: L+=[oldcamp(b)]
    await asyncio.gather(*L)
if __name__=='__main__': go(f)
