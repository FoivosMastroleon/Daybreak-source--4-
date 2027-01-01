# the dealer in the cave: where he stands, what he sells, and the two new things taken from the bag
from ck_h import *
async def f(g):
    E=g.E; await setup(g); await E(ADV); await E("window.__noTips=1;game.entered=async()=>{};0")
    await E("(async()=>{const G=game;G.busy=false;G.ui.say=null;G.set('trIn');G.set('trPass');G.save.money=500;G.loadMap('cave',7,9,'up');await adv(20,true)})()")
    print('free round him',await E("(()=>{const w=game.world,e=w.ents.find(e=>e.id==='glowray');const r=[];for(const [x,y] of [[0,1],[1,0],[-1,0],[0,0]])r.push(w.solid[(e.y+y)*w.w+e.x+x]);const obj=game.maps.cave.objs.filter(o=>Math.abs(o.x-e.x)<3&&Math.abs(o.y-e.y)<3).map(o=>o.t+o.x+','+o.y);return JSON.stringify([e.x,e.y,e.hidden,r,obj,game.maps.cave.npcs.filter(n=>n.x===e.x&&n.y===e.y).map(n=>n.id)])})()"))
    shot=await pic(g,1,(0,0,1200,900))
    r=await E("""(async()=>{const G=game,out=[],L=[];const say=G.say;G.say=async(t,w)=>{L.push((w||'')+': '+t)};let n=0;const ch=G.ui.choose.bind(G.ui);G.ui.choose=async(o)=>{L.push(o.join(' | '));n++;return n===1?0:n===2?1:o.length-1};G.shop_=1;
      const S=(window.__scripts||window.__SCRIPTS);await S.cavedeal(G);out.push(...L,'bag '+G.save.bag.mdma+' '+G.save.bag.ecstasy+' money '+G.save.money);G.ui.choose=ch;
      for(const k of ['mdma','ecstasy']){G.wait=async()=>{};const ok=await G.useItem(k);out.push(k+' '+ok+' '+JSON.stringify(G.drugT)+' mods '+JSON.stringify(G.fightMods()))}
      G.say=say;G.drugT.mdma=.05;G.drugT.xtc=.05;for(let i=0;i<20;i++)step(1/60);out.push('after '+JSON.stringify(G.drugT));return out.join('\\n')})()""")
    print(r); print('ok  ' if 'bag 1 1 money 435' in r and '"mdma":60' in r and '"xtc":50' in r else 'FAIL','sold, and both of them work'); sheet([[shot]],'cavedeal'); print('ERR',[e for e in g.errs if 'railing' not in e][:6])
run(f)
