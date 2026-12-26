# finding each other through the meeting point: short code, Continue, a third one, a dead broker, a dropped line
import subprocess
from net_h import *
P=sys.argv[1] if len(sys.argv)>1 else 'ok'
URL={'ok':"['ws://127.0.0.1:18883/mqtt']",'one':"['ws://127.0.0.1:1/mqtt','ws://127.0.0.1:18883/mqtt']",'two':"['ws://127.0.0.1:18883/mqtt','ws://127.0.0.1:18884/mqtt']"}[P]
def broker(p): q=subprocess.Popen(['node','/home/claude/broker/b.mjs',str(p)],stdout=open(f'/tmp/broker{p}.log','w'),stderr=subprocess.STDOUT); return q
async def f(b):
    B=[broker(18883)]+([broker(18884)] if P=='two' else []); await asyncio.sleep(1.5)
    try: await g(b,B)
    finally: [q.kill() for q in B]
async def start(b,n,store=None):
    w=await game(b,n,store=store); await w.E(f"window.__post={URL};0"); return w
async def dump(w): return json.loads(await w.E("JSON.stringify(Object.fromEntries(Object.entries(localStorage)))"))
async def g(b,B):
    A,Bo,C=await asyncio.gather(*[start(b,n) for n in('Ann','Bob','Cid')])
    for w,n,i in((A,'Ann',2),(Bo,'Bob',1),(C,'Cid',5)): await online(w,n,i)
    await click(A,'Start a new campaign'); await A.until("/[A-Z2-9]{4}-[A-Z2-9]{4}/.test(document.querySelector('#coop .big span')?.textContent)",8); code=await A.E("document.querySelector('#coop .big span').textContent"); print('code',code); await asyncio.sleep(1); await A.shot('m_host',4)
    await click(Bo,'Join a friend'); await asyncio.sleep(.3); await Bo.shot('m_join',3); await Bo.pg.locator('#coop textarea').first.fill('hey: '+code.lower()); t=await A.until("__lobby.guys.size===1",15); ok('a friend types the short code and is there',t is not None,t)
    await click(C,'Join a friend'); await C.pg.locator('#coop textarea').first.fill(code.replace('-','')); t=await A.until("__lobby.guys.size===2",15); ok('the third one uses the same code',t is not None,t); await asyncio.sleep(.5); await A.shot('m_three',3)
    await click(A,'Start with these 3'); t=[await w.until("!!game.coop&&!game.coop.stopped",25) for w in(A,Bo,C)]; ok('they play',None not in t,t); await asyncio.gather(*[w.E(SKIP) for w in(A,Bo,C)]); await asyncio.sleep(3)
    q=[await w.E("__lobby.room&&__lobby.room.awake") for w in(A,Bo,C)]; ok('nobody is at the meeting point any more',q==[False]*3,q)
    # one line breaks in the middle of the game: they find each other again by themselves
    await C.E("[...game.coop.s.net.lines.values()].forEach(l=>l.pc.close());0"); await C.E("game.coop.s.net.lines.forEach(l=>l.end&&l.end());0"); await asyncio.sleep(1); print('cut',await C.E("game.coop.s.online().length"),await A.E("game.coop.s.online().length")); t=[await w.until("game.coop.s.online().length===3&&!game.coop.stopped",30) for w in(A,Bo,C)]; ok('a broken connection comes back by itself',None not in t,t)
    # everybody closes the game. Later two of them press Continue
    st=[await dump(w) for w in(A,Bo,C)]; [await w.c.close() for w in(A,Bo,C)]; await asyncio.sleep(1)
    A,C=await asyncio.gather(start(b,'Ann',st[0]),start(b,'Cid',st[2]))
    for w in(A,C): await w.until("!!game.ui.choice",20); await w.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')"); await w.until("!document.getElementById('coop').hidden",10)
    await click(A,'Continue'); await asyncio.sleep(2.5); await A.shot('m_wait',4); await click(C,'Continue'); t=[await w.until("!!game.coop&&!game.coop.stopped",25) for w in(A,C)]; ok('Continue on both PCs is enough',None not in t,t); ok('no window is in the way',await A.E("document.getElementById('coop').hidden") and await C.E("document.getElementById('coop').hidden"))
    Bo=await start(b,'Bob',st[1]); await Bo.until("!!game.ui.choice",20); await Bo.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await Bo.E("__input.up('a')"); await Bo.until("!document.getElementById('coop').hidden",10); await click(Bo,'Continue'); t=[await w.until("!!game.coop&&!game.coop.stopped&&game.coop.s.online().length===3",30) for w in(A,Bo,C)]; ok('the third one comes later, the same way',None not in t,t)
    # the saves in a file, brought in on an empty PC
    s=await Bo.E("(async()=>{let r;const o=URL.createObjectURL;URL.createObjectURL=x=>{r=x;return o(x)};return 0})()"); 
    log=open('/tmp/broker18883.log').read(); ok('nobody at the meeting point can read along','READABLE' not in log and 'scrambled' in log and 'ERR' not in log,[len(log.splitlines()),log.count('client ')])
if __name__=="__main__": go(f)
