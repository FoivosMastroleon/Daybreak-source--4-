"""couches, beanbags, thrones, swings, slides, mats, TV, decks, pizza, kiosks: Y really does it, and you get up again"""
import sys,json; sys.path.insert(0,'/home/claude')
from mt_h import *
bad=[]
def ok(c,t):
    P(('  ok  ' if c else '  BAD ')+t)
    if not c: bad.append(t)
async def f(g):
    await setup(g); shots='shots' in sys.argv
    await g.E("""window.useIt=async(t,n=0,text)=>{const w=game.world,o=w.def.objs.filter(o=>o.t===t&&(!text||o.text===text))[n];if(!o)return 'no '+t;const W=o.w||objSize(o).w,H=o.h||objSize(o).h;const sp=[];for(let i=0;i<W;i++)sp.push([o.x+i,o.y+H,'up'],[o.x+i,o.y-1,'down']);for(let j=0;j<H;j++)sp.push([o.x-1,o.y+j,'right'],[o.x+W,o.y+j,'left']);
      for(const [x,y,d] of sp){if(x<0||y<0||x>=w.w||y>=w.h||w.blocked(x,y,game.player)||w.warpTiles.has(x+','+y))continue;at(x,y,d);const a=game.findAct();if(!a||Math.hypot(a.x-(o.x+W/2)*16,a.y-(o.y+H/2)*16)>6)continue;TT();a.run();step(.1,1/30);await W8();return a.verb}return 'no spot'};0""")
    sit=[('home','sofa'),('home','beanbag'),('clubhouse','sofa'),('petarHome','sofa'),('office','sofa'),('casagrande','sofa'),('casagrande','beanbag'),('hollow','sofa'),('sewers','beanbag'),('sewers','throne'),('treehouse','beanbag'),('xaravgi','swings')]
    for m,t in sit:
        await g.go(m,3,3,14); await g.E("game.world.ents.forEach(e=>e.hidden=true);game.busy=false;0")
        v=await g.E(f"useIt('{t}')"); r=await g.E("(async()=>{for(let i=0;i<120&&__seat.st!=='sit';i++){step(.1,1/30);await W8()}step(1.5,1/30);const p=game.player;return JSON.stringify([__seat.st,p.dir,p.sitK,Math.round(p.px),Math.round(p.py),__seat.bench&&[__seat.bench.x,__seat.bench.y],p.z])})()")
        q=json.loads(r); ok(q[0]=='sit',f'{m} {t}: {v}, sits {r}')
        if shots: await g.shot(f'use_{m}_{t}',2,hud=True)
        r=await g.E("(async()=>{tap('a',.1);for(let i=0;i<60&&(__seat.st!=='off'||game.player.moving);i++){step(.1,1/30);await W8()}const p=game.player;const x=p.x;let mv=0;for(const d of ['left','right','up','down']){const a=p.px,b=p.py;__input.down(d);step(.4,1/30);__input.up(d);step(.2,1/30);mv+=Math.hypot(p.px-a,p.py-b)}return JSON.stringify([__seat.st,p.z||0,game.world.solid[p.y*game.world.w+p.x],mv>8])})()"); q=json.loads(r); ok(q[0]=='off' and not q[1] and q[3],f'   gets up and walks off {r}')
    async def script(m,t,picks,check,name,text=None):
        await g.go(m,3,3,14); await g.E(f"game.world.ents.forEach(e=>e.hidden=true);game.busy=false;window.pickI={json.dumps(picks)};window.T=T=[];0")
        await g.E("game.save.party[0].hp=20;0"); v=await g.E(f"useIt('{t}',0,{json.dumps(text) if text else 'undefined'})"); q=await g.E("quiet(20)"); r=await g.E(check); ok(q=='ok' and r is True,f'{m} {t}: {v} {q} {r} '+str(await g.E("T.join(' | ').slice(0,160)+' / '+TT()")))
    await script('xaravgi','slide',[0],"(!game.player.z&&!game.player.moving)",'slide')
    await script('panorama','yogamat',[0],"game.save.party[0].hp>20&&!game.player.yoga",'yoga')
    await script('casagrande','decks',[0],"true",'decks')
    await script('home','tv',[1,0,4],"T.length>3",'tv')
    await script('home','pizza',[0],"game.save.party[0].hp>20",'pizza')
    await script('panorama','kiosk',[3,3],"T.length>0",'kiosk','giorgaras')
    await script('xaravgi','kiosk',[4],"T.length>0",'kiosk nobody')
    await g.go('xaravgi',3,3,14); await g.E("game.busy=false;window.pickI=[2];window.T=T=[];0"); v=await g.E("useIt('kiosk')"); q=await g.E("quiet(12)"); t=await g.E("T.join(' | ')"); ok('GOSSIP' in t,f'square kiosk with Honey Bob: {v} {t[:120]}')
    P('BAD: '+str(bad) if bad else 'ALL FINE')
run(f,gfx='cur',w=900,h=660)
