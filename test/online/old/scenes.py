from strip import *
import json
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); ims=[]
    async def play(tag,js,n=14,skip=0):
        await E("window.pickI=0;void game.runScript(()=>%s);st(.5)"%js); seen=set()
        for i in range(n):
            t=await E("game.ui.choice?'?':(game.ui.say&&(game.ui.say.text||''))||''")
            if t=='?': await E("tap('a',.05);st(.4)"); continue
            if not t: await E("st(.5)"); 
            r=json.loads(await E("JSON.stringify([...__stage.S.used].map(e=>[e.def&&e.def.name||'me',e.emote&&e.emote.id,e.prop&&e.prop.k,e.blanket||0]))"))
            key=json.dumps(r)
            if any(q[2] or q[3] for q in r) and key not in seen and len(ims)<4 and any(q[2] in ('jar','towel') for q in r):
                seen.add(key); await E("st(.9)"); await E(AIM); await g.shot('_w',0.1); await E(AIM); nm='sc%d'%len(ims); await g.shot(nm,0.1,hud=True); ims.append(nm); P(tag+' '+t[:90]+' '+key)
            await E("tap('a',.05);st(.15);tap('a',.05);st(.5)")
        await E("game.ui.say=null;game.ui.choice=null;game.busy=false;__HOOKS.stageOff(game);0")
    fl="for(const k of ['ch1Start','metGiorgio','ch1Done','ch2Start','rentAssigned','rentKiosk','rentSouvlaki','rentCafe'])game.set(k,true);0"
    await E(fl); await g.go('restaurant',4,4,14); P(await E("JSON.stringify(game.world.ents.filter(e=>!e.hidden&&e.def).map(e=>[e.id,e.x,e.y]))"))
    await E("near('gioni')"); await play('johnny',"__scripts.gioni(game,ent('gioni'))",26)
    await E("for(const k of ['ch2Done','o2Start'])game.set(k,true);0"); await g.go('xaravgi',17,18,14); await E("at(17,18,'left')"); await play('bob',"__scripts.kiosk(game,ent('kioskman'))",10)
    o=Image.new('RGB',(4*480,((len(ims)+3)//4)*352))
    for i,nm in enumerate(ims): o.paste(Image.open(D+nm+'.jpg').convert('RGB').resize((480,352)),((i%4)*480,(i//4)*352))
    o.save(D+'scenes79b.jpg',quality=88)
AIM="(()=>{const r=game.r3d,a=game.player,S=__stage.S,o=S.focus||(S.last&&S.last!==a?S.last:S.prev||a),P=1.5/16;r.talkK=1;r.talkT=1;r.talkS=3.1*Math.abs(a.py-o.py)/(Math.hypot(a.px-o.px,a.py-o.py)||1);r.talkW=Math.hypot(a.px-o.px,a.py-o.py)*P;const x=((a.px+o.px)/2+8)*P,z=((a.py+o.py)/2+9)*P;r.talkP.set(x,r.w3.indoor?0:r.w3.el(x,z),z)})()"
run(f)
