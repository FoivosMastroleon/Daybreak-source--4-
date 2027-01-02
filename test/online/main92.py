# 9.2.1: the song of the street. Where it plays, where another one does, how it steps back and comes again, the loop, your own list; alone (solo) and for a guest (online)
import sys, asyncio
if 'online' in sys.argv:
    from net_h import *
    from co21 import two, go_to
    B="(()=>{const v=__score.base;return [v&&v.id,v?+v.out.gain.value.toFixed(3):0,__score.cur&&__score.cur.id,game.coop.mapId()]})()"
    async def f(b):
        A,G=await two(b); await go_to([A,G],'xaravgi',22,20)
        for w in(A,G): await w.E("window.__noTips=1;music.unlock();0")
        for w,n in((A,'one'),(G,'the other')): t=await w.until("__score.base&&__score.base.id==='mainwalk'&&__score.base.out.gain.value>.1",15); ok(n+': the main song in the street',t is not None,await w.E(B))
        H=A if await A.E("game.coop.host") else G; W=G if H is A else A
        await W.E("game.runScript(()=>game.warp('rustworks',12,12,'down'),'must');0"); t=await W.until("game.coop.mapId()==='rustworks'&&__score.base&&__score.base.id==='upopsifio'&&__score.base.out.gain.value>.1",20); ok('the guest hears the song of the Rustworks',t is not None,await W.E(B)); ok('the host still hears the main song',(await H.E(B))[0]=='mainwalk',await H.E(B))
        print('BAD: '+str(bad) if bad else 'ALL FINE')
    go(f)
else:
    from song88 import *
    import numpy as np
    bad=[]
    def ok(n,c,*a): print('ok  ' if c else 'FAIL',n,*a,flush=True); c or bad.append(n)
    async def f(g):
        E=g.E
        await setup(g); t=await g.until("__score.base&&__score.base.id==='mainwalk'",12); ok('it starts',t is not None,t,await E("game.scene"))
        S="(()=>{const v=__score.base;return [v&&v.id,v?+v.pos()[0].toFixed(1):0,v?+v.out.gain.value.toFixed(3):0,__score.cur&&__score.cur.id,game.save.map]})()"
        async def to(m,x=12,y=12): await E(f"game.scene='world';game.busy=false;game.ui.say=game.ui.choice=null;game.loadMap('{m}',{x},{y},'down');game.fade=game.fadeTarget=0;0")
        L={}
        for m,i in(('xaravgi','mainwalk'),('avenue','mainwalk'),('netcafe','mainwalk'),('rustworks','upopsifio'),('flats','mainwalk')):
            await to(m,5 if m=='netcafe' else 12,5 if m=='netcafe' else 12); t=await g.until(f"__score.base&&__score.base.id==='{i}'&&__score.base.out.gain.value>.1",12); await g.w(2.5); x=await g.rec(2); L[m]=db(x); ok(m+': '+i,t is not None and db(x)>-45,await E(S),db(x),'dB')
        ok('both are about as loud',abs(L['xaravgi']-L['rustworks'])<7,L)
        for m,i in(('moon','green'),('dream','gaia'),('cave','losing')):
            p=await E(S); await to(m,8,14); t=await g.until(f"__score.cur&&__score.cur.id==='{i}'&&!__score.base",14); ok(m+' keeps its own song, the other one is silent',t is not None,await E(S))
        await to('xaravgi'); t=await g.until("__score.base&&__score.base.out.gain.value>.1&&!__score.cur",14); ok('and comes again after it',t is not None,await E(S))
        # round and round: what you hear over the join is as loud as the bar before it
        k=await E("(()=>{const n=Object.getPrototypeOf(__score.base).constructor,b=__score.base,c=music.ctx,s=__songs.SONGS.mainwalk;b.stop(.1);__score.base=new n(c,'mainwalk',false,b.buf,s.seam-3);return 1})()"); await g.w(1.2); x=await g.rec(4); sr=await E("music.ctx.sampleRate"); w=int(sr*.15); e=[db(x[i:i+w]) for i in range(0,len(x)-w,w)]; p=await E(S); ok('the loop has no hole',k and min(e)>np.median(e)-16 and p[1]<6,'quietest',min(e),'normal',float(np.median(e)),p)
        # his own list
        await E("(async()=>{const b=await __score.file('electro');music.addFiles([new File([b],'mine.webm',{type:'audio/webm'})])})()"); await g.w(2); ok('a list of his own alone changes nothing',(await E(S))[0]=='mainwalk' and await E("music.duck===0"),await E("[__songs.choice(),music.duck]"))
        await E("__songs.choose('both');0"); await g.w(4); ok('"and mine": his list in the street',(await E(S))[0] is None and await E("music.duck===1&&music.level>.05"),await E("[music.duck,music.level]")); await to('rustworks'); await g.w(4); ok('but the Rustworks keep their song',(await E(S))[0]=='upopsifio' and await E("music.duck===0"),await E(S))
        await E("__songs.choose('mine');0"); await g.w(4); ok('"only mine": only his',(await E(S))[0] is None and await E("music.duck===1"),await E(S)); await E("__songs.choose('game');0")
        await g.until("__score.base",8); await E("music.enabled=false;0"); await g.w(4); ok('music off: silence',(await E(S))[0] is None,await E(S)); g.errs[:]=[e for e in g.errs if 'ScriptProcessor' not in e]; print('BAD: '+str(bad) if bad else 'ALL FINE')
    run(f)
