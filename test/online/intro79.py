from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('home',4,4,9)
    await E("window.done=0;void game.runScript(async()=>{await __intro(game);window.done=1});st(.6)")
    ims=[]; last=None; n=0
    for i in range(150):
        r=await E("game.cine?JSON.stringify([game.cine.caps[0]&&game.cine.caps[0].text||'',+game.cine.t.toFixed(1),game.cine.dur,game.save.map,game.fade]):'end'")
        if r=='end': break
        import json; q=json.loads(r)
        key=q[0]
        if key!=last:
            last=key; n+=1; P(n,)if False else P(str(n)+' '+r)
            if n<7: await E("(async()=>{await st(.7);game.cine.next=true;await st(1.6)})()"); continue
        if q[4]>0.05: await E("st(.3)"); continue
        for t in (0.35,0.8):
            await E(f"(async()=>{{let k=0;while(game.cine&&game.cine.t<{t}*game.cine.dur&&k++<200)await st(.1)}})()"); nm=f'in{n}_{int(t*100)}'; await g.shot('_w',0.1,hud=True); await g.shot(nm,0.1,hud=True); ims.append(nm)
        await E("(async()=>{game.cine.next=true;await st(1.8)})()")
    P(ims)
    o=Image.new('RGB',(4*480,((len(ims)+3)//4)*352))
    for i,nm in enumerate(ims): o.paste(Image.open(D+nm+'.jpg').convert('RGB').resize((480,352)),((i%4)*480,(i//4)*352))
    o.save(D+'intro79.jpg',quality=90)
run(f)
