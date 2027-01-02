# several full games on one PC, each its own browser profile, connected through the real lobby
from paths import *
import asyncio, json, time, sys
from playwright.async_api import async_playwright
import os
GAME=os.environ.get('GAME') or PAGE
O=SHOTS; bad=[]
def ok(n,c,x=''): print(('ok   ' if c else 'FAIL ')+n,x,flush=True); (None if c else bad.append(n)); return c
TURBO=float(os.environ.get('TURBO','1'))
FAST="(()=>{const K=%g;if(K===1)return;const pn=performance.now.bind(performance),dn=Date.now.bind(Date),p0=pn(),d0=dn(),st=window.setTimeout.bind(window),si=window.setInterval.bind(window);performance.now=()=>p0+(pn()-p0)*K;Date.now=()=>Math.floor(d0+(dn()-d0)*K);window.setTimeout=(f,t,...a)=>st(f,(t||0)/K,...a);window.setInterval=(f,t,...a)=>si(f,(t||0)/K,...a)})();"%TURBO
# a bad line. The 'sure' channel keeps its order, as the real one does: every timer sends the oldest message that waits
LINE='''(()=>{const S=RTCDataChannel.prototype.send,Q=new WeakMap();window.__net=null;window.__sent=[0,0];RTCDataChannel.prototype.send=function(d){__sent[0]++;__sent[1]+=d.length;const N=window.__net;if(!N)return S.call(this,d);const now=performance.now(),fast=this.label==='fast';let lost=Math.random()<N.loss;if(N.until>now)lost=true;if(fast){if(lost)return;setTimeout(()=>{try{this.readyState==='open'&&S.call(this,d)}catch{}},N.ms+Math.random()*N.jit);return}
let t=now+N.ms+Math.random()*N.jit+(lost?(N.until>now?N.until-now:0)+300+Math.random()*300:0);let q=Q.get(this);if(!q)Q.set(this,q={l:[],t:0});q.t=t=Math.max(t,q.t);q.l.push(d);setTimeout(()=>{const x=q.l.shift();try{this.readyState==='open'&&S.call(this,x)}catch{}},t-now)};})();'''
seen={}
def err(n,e):
    k=n+' '+str(e)[:160]; seen[k]=seen.get(k,0)+1
    if seen[k]==1: bad.append(k); print('ERR',n,(getattr(e,'stack',None) or str(e))[:700],flush=True)
class W:
    def __init__(s,pg,name): s.pg=pg; s.n=name; s.E=pg.evaluate
    async def until(s,js,t=15):
        t0=time.time()
        while time.time()-t0<t:
            if await s.E(js): return round(time.time()-t0,1)
            await asyncio.sleep(.1)
        return None
    async def shot(s,name,n=2):
        await s.E("document.getElementById('boot')?.remove();0")
        await s.E(f"(async()=>{{for(let i=0;i<{n};i++){{game.lastTime=performance.now()-33;game.blind=false;game.frame(performance.now());game.blind=true;await new Promise(r=>setTimeout(r,0))}}}})()"); await s.pg.screenshot(path=O+name+'.jpg',type='jpeg',quality=88)
PAGES=[]
async def warp_all(m,x,y,d='down'):
    """everybody goes on his own now: send each player that is in the game"""
    for i,w in enumerate(PAGES):
        try:
            if w.pg.is_closed() or not await w.E("!!game.coop&&game.coop.entered&&!game.coop.left"): continue
            for _ in range(3):
                await w.until("!game.busy&&game.fade===0",10); await w.E(f"game.runScript(()=>game.warp('{m}',{x+i},{y},'{d}'));0")
                if await w.until(f"game.coop.mapId()==='{m}'&&game.fade===0",10) is not None: break
        except Exception: pass
async def game(b,name,gfx='cur',store=None,ctx=None):
    c=ctx or await b.new_context(viewport={'width':1100,'height':860}); await c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','data:','blob:')) else r.abort())
    await c.add_init_script('navigator.getGamepads=()=>[]'); await c.add_init_script(FAST); await c.add_init_script(LINE); await c.add_init_script(f"window.__post=window.__post||[];window.__noAdapt=window.__keepPicture=true;window.__pause=true;window.__badtrip=false;try{{localStorage.setItem('xaravgi-gfx','{gfx}');"+(''.join(f"localStorage.setItem({json.dumps(k)},{json.dumps(v)});" for k,v in (store or {}).items()))+"}catch(e){}")
    if not ctx: q=await c.new_page(); await q.goto(URL_BLANK)
    pg=await c.new_page(); w=W(pg,name); w.c=c; pg.on('pageerror',lambda e:err(name,e)); pg.on('console',lambda m:print('CON',name,m.text[:300]) if m.type in('error','warning') and 'GPU stall' not in m.text and 'X3595' not in m.text and 'ERR_' not in m.text else None)
    await pg.goto(furl(GAME)); await pg.wait_for_function('!!window.game&&!!game.player',timeout=90000)
    await w.E("game.blind=true;window.BT=setInterval(()=>game.frame(performance.now()),33);0"); PAGES.append(w); return w
async def watch(w):
    s=await w.c.new_cdp_session(w.pg); await s.send('Debugger.enable')
    async def stack(p):
        print('STUCK',w.n); [print('   ',c['functionName'],c['location']['lineNumber']+1) for c in p['callFrames'][:14]]
        try:
            for i in range(3):
                r=await s.send('Debugger.evaluateOnCallFrame',{'callFrameId':p['callFrames'][i]['callFrameId'],'expression':"(()=>{try{return JSON.stringify([game.world.def.id,game.scene,game.busy,game.player.x,game.player.y])}catch(e){return ''+e}})()"}); print(r.get('result',{}).get('value')); break
        except Exception as e: print(e)
        await s.send('Debugger.resume')
    s.on('Debugger.paused',lambda p:asyncio.create_task(stack(p))); w.dbg=s
async def guard(L,co,t):
    k=asyncio.ensure_future(co)
    d,_=await asyncio.wait([k],timeout=t)
    if d: return k.result()
    for w in L:
        try: print(w.n,'answers',await asyncio.wait_for(w.E("JSON.stringify([game.world.def.id,game.scene,game.busy,!!game.cine,!!game.ui.say,!!game.ui.choice,game.coop&&game.coop.stopped])"),3))
        except asyncio.TimeoutError:
            for i in range(3): await w.dbg.send('Debugger.pause'); await asyncio.sleep(1)
    raise SystemExit('hung')
async def click(w,text): await w.pg.locator('#coop button',has_text=text).first.click()
async def meet(a,b,host_page=True):
    """a invites, b joins, through the windows"""
    t=await a.until("document.querySelector('#coop textarea[readonly]')?.value.startsWith('DAYBREAK-')",12); assert t is not None,'no invite'
    inv=await a.pg.locator('#coop textarea[readonly]').first.input_value(); await b.pg.locator('#coop textarea:not([readonly])').first.fill('here bro: '+inv)
    t=await b.until("document.querySelector('#coop textarea[readonly]')?.value.startsWith('DAYBREAK-')",12); assert t is not None,'no answer'
    ans=await b.pg.locator('#coop textarea[readonly]').first.input_value(); await a.pg.locator('#coop textarea:not([readonly])').first.fill(ans)
async def online(w,name,face):
    t=await w.until("!!game.ui.choice",20); await w.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')"); await w.until("!document.getElementById('coop').hidden",10)
    await w.pg.locator('#coop input').first.fill(name); await w.pg.locator('#coop .faces button').nth(face).click()
def go(f):
    async def m():
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=CHROME,args=['--no-sandbox',*GL,'--enable-precise-memory-info','--js-flags=--expose-gc','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'])
            try: await f(b)
            finally: await b.close()
    asyncio.run(m()); print('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
SKIP="(async()=>{if(!window.KEEP)game.set('tip_card');for(let i=0;i<400;i++){if(!game.busy&&!game.cine&&!game.ui.active&&game.fade===0)return i;if(game.cine)game.cine.skip=true;else if(game.card||game.ui.choice||game.ui.say){__input.down('a');await new Promise(r=>setTimeout(r,60));__input.up('a')}await new Promise(r=>setTimeout(r,60))}return -1})()"
