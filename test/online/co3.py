from net_h import *
RUN="window.BT=setInterval(()=>game.frame(performance.now()),33);0"
async def opt(w,text):
    await w.until("!!game.ui.choice",20); await w.E(f"game.ui.choice.idx=game.ui.choice.opts.indexOf('{text}');__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')")
async def f(b):
    A,B,C=await asyncio.gather(*[game(b,n) for n in('Ann','Bob','Cid')])
    for w,n,i in((A,'Ann',2),(B,'Bob',1),(C,'Cid',5)): await online(w,n,i)
    await A.pg.screenshot(path=O+'l_home.jpg',type='jpeg',quality=88)
    await click(A,'Start a new campaign'); await click(B,'Join a friend'); await click(C,'Join a friend'); await meet(A,B); await A.until("__lobby.guys.size===1",15); await asyncio.sleep(.5); await meet(A,C); t=await A.until("__lobby.guys.size===2",20); ok('three in the lobby',t is not None,t); await A.pg.screenshot(path=O+'l_three.jpg',type='jpeg',quality=88)
    await click(A,'Start with these 3'); t=[await w.until("!!game.coop&&!game.coop.stopped&&game.coop.s.online().length===3",20) for w in(A,B,C)]; ok('three are in the game and all see each other',None not in t,t)
    await asyncio.gather(*[w.E(SKIP) for w in(A,B,C)]); ws={'host':None}
    async def who(L):
        for w in L:
            if await w.E("!!game.coop&&game.coop.host&&!game.coop.stopped"): return w
    H=await who((A,B,C)); print('host',H.n); await H.E("game.runScript(()=>game.warp('xaravgi',22,24,'down'));0"); t=[await w.until("game.coop.mapId()==='xaravgi'&&game.fade===0",15) for w in(A,B,C)]; await asyncio.sleep(2); ok('three walk the same street',None not in t and all([await w.E("[...game.coop.others.values()].every(o=>o.here)") for w in(A,B,C)])); await H.shot('c_three',14)
    p=[await w.E("[game.player.x,game.player.y].join()") for w in(A,B,C)]; ok('nobody stands inside another',len(set(p))==3,p)
    # traffic on the wire
    r=await H.E("(async()=>{let n=0,k=0;const t=game.coop.s.net,o=t.send.bind(t);t.send=(id,m,r)=>{n+=JSON.stringify(m).length;k++;return o(id,m,r)};await new Promise(r=>setTimeout(r,4000));t.send=o;return [Math.round(n/4),Math.round(k/4)]})()"); ok('light on the line',r[0]<60000,f'{r[0]/1000:.1f} KB/s, {r[1]} messages/s from the host to two friends')
    # the host's window closes
    L=[w for w in(A,B,C) if w is not H]; await L[0].E("game.addMoney(11);0"); await asyncio.sleep(2); tm=await L[0].E("game.save.time"); DUMP=await H.E("Object.fromEntries(Object.entries(localStorage))"); await H.pg.close(run_before_unload=False); await L[0].until("game.coop.s.hostId===null||game.coop.host||[...game.coop.s.peers.values()].filter(p=>p.up).length<2",10); t0=time.time(); N=None
    while time.time()-t0<20 and not N: N=await who(L); await asyncio.sleep(.1)
    ok('another player takes over',N is not None,f'{time.time()-t0:.1f} s, {N and N.n}'); G=[w for w in L if w is not N][0]; await G.until("!game.coop.stopped",10); await asyncio.sleep(3); q=[await w.E("[game.world.ents.filter(e=>!e.hidden).length,game.world.activeCars().length,game.coop.mapId(),game.save.time,game.scene,game.busy].join()") for w in(N,G)]; ok('with a living street',int(q[0].split(',')[0])>10 and int(q[0].split(',')[1])>2 and abs(int(q[0].split(',')[0])-int(q[1].split(',')[0]))<3,q)
    x0=await G.E("[...game.world.ents].filter(e=>!e.hidden).map(e=>e.px+e.py).join()"); await asyncio.sleep(3); ok('people keep walking for the guest',x0!=await G.E("[...game.world.ents].filter(e=>!e.hidden).map(e=>e.px+e.py).join()")); await G.shot('c_after',14)
    # a frozen window
    asyncio.create_task(G.E("(()=>{const t=Date.now();while(Date.now()-t<9000);return 1})()")); t=await N.until("game.coop.stopped",9); await N.shot('c_wait',3); ok('one frozen: the world stops',t is not None,t); t=await N.until("!game.coop.stopped",20); ok('and goes on when he is back',t is not None,t)
    # the closed one comes back, with only what his PC remembers; he continues and pastes an invite
    R=await game(b,H.n,ctx=H.c,store=DUMP); await opt(R,'PLAY ONLINE'); await R.until("!document.getElementById('coop').hidden",10); await R.pg.screenshot(path=O+'l_list.jpg',type='jpeg',quality=88); print('stored',await R.E("JSON.stringify([Object.keys(localStorage),localStorage.getItem('daybreak-co-list'),localStorage.getItem('daybreak-name'),__lobby.page])"),[await q.evaluate("Object.keys(localStorage).join()") for q in H.c.pages]); ok('his campaign is in the list',await R.pg.locator('#coop button',has_text='Continue').count()==1)
    await click(R,'Continue'); await asyncio.sleep(1); await R.pg.screenshot(path=O+'l_invite.jpg',type='jpeg',quality=88)
    await N.E("game.openLobby('invite');0"); t=await R.until("[...document.querySelectorAll('#coop textarea[readonly]')][0]?.value.startsWith('DAYBREAK-')",12); inv=await R.pg.locator('#coop textarea[readonly]').first.input_value()
    await N.until("[...document.querySelectorAll('#coop textarea[readonly]')][0]?.value.startsWith('DAYBREAK-')",12); box=N.pg.locator('#coop textarea[placeholder="Paste the invite"]'); await box.fill(inv); await N.until("document.querySelectorAll('#coop textarea[readonly]').length===2",12); ans=await N.pg.locator('#coop textarea[readonly]').nth(1).input_value(); await R.pg.locator('#coop textarea[placeholder="Paste the answer"]').fill(ans)
    t=await R.until("!!game.coop&&!game.coop.stopped&&game.coop.s.online().length===3",25); ok('and he is back in the same campaign',t is not None,t); await asyncio.sleep(3); await R.E(SKIP); d=[await w.E("JSON.stringify([game.coop.mapId(),game.coop.s.done.rev>0,Object.values(game.coop.s.camp.players).map(p=>p.money).sort(),game.coop.s.role,document.getElementById('coop').hidden])") for w in(N,G,R)]; ok('same place, same save',len({json.dumps(json.loads(x)[:3]) for x in d})==1,d); await R.shot('c_back',10)
    # a lone player leaves for the title and plays alone
    await R.E("game.goTitle();0"); await asyncio.sleep(1); await R.until("!!game.ui.choice",15); print('title',await R.E("[game.scene,!!game.coop,game.ui.choice&&game.ui.choice.opts.join('/')].join()")); ok('the others go on',await N.until("game.coop.s.online().length===2&&!game.coop.stopped",10) is not None)
go(f)
