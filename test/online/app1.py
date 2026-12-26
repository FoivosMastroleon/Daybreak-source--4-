# the program itself (Electron), driven through its debugging port: saves in files, closing, updating, playing together
import asyncio, json, os, shutil, signal, subprocess, sys, time, glob
from net_h import ok, bad, click, W, SKIP, online
from playwright.async_api import async_playwright
APP='/home/claude/xaravgi/app'; CMD=os.environ.get('CMD',APP+'/node_modules/electron/dist/electron '+APP).split()
class P:
    def __init__(s,name,port,home): s.n=name; s.port=port; s.home=home; s.p=None
    async def start(s,pw,args=()):
        env={**os.environ,'DAYBREAK_HOME':s.home}; s.log=open(f'/tmp/app_{s.n}.log','a'); s.p=subprocess.Popen(CMD+['--no-sandbox',f'--remote-debugging-port={s.port}','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist',*args],env=env,stdout=s.log,stderr=s.log,preexec_fn=os.setsid)
        for _ in range(150):
            try: s.b=await pw.chromium.connect_over_cdp(f'http://127.0.0.1:{s.port}'); break
            except Exception: await asyncio.sleep(.4)
        for _ in range(100):
            pg=[q for c in s.b.contexts for q in c.pages if 'Daybreak' in q.url]
            if pg: break
            await asyncio.sleep(.2)
        s.w=W(pg[0],s.n); pg[0].on('pageerror',lambda e:(bad.append(str(e)),print('ERR',s.n,e))); await pg[0].wait_for_function('!!window.game&&!!game.player',timeout=120000); await s.w.E("window.__post=['ws://127.0.0.1:18883/mqtt'];window.__pause=true;window.__noAdapt=true;game.blind=true;window.BT=setInterval(()=>game.frame(performance.now()),33);0"); return s.w
    def alive(s): return s.p.poll() is None
    def kill(s):
        try: os.killpg(s.p.pid,signal.SIGKILL)
        except ProcessLookupError: pass
async def main():
    for d in glob.glob('/tmp/dh_*'): shutil.rmtree(d)
    br=subprocess.Popen(['node','/home/claude/broker/b.mjs','18883'],stdout=subprocess.DEVNULL); L=[]
    async with async_playwright() as pw:
        try: await go(pw,L)
        finally: [p.kill() for p in L]; br.kill()
    print('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
async def go(pw,L):
    A=P('Ann',9301,'/tmp/dh_a'); L.append(A); t0=time.time(); w=await A.start(pw); print('up after',round(time.time()-t0,1),'s'); await w.until("!!game.ui.choice",20)
    ok('the page only gets the small door',await w.E("typeof require==='undefined'&&typeof process==='undefined'&&Object.keys(desk).sort().join()==='del,folder,full,get,keys,log,logs,onFull,quit,set,update'")); o=await w.E("game.ui.choice.opts.join()"); ok('menu',o=='NEW GAME,PLAY ONLINE,QUIT GAME',o)
    r=await w.E("(()=>{const o=[];for(const k of ['../x','a/b','a.b','','C:\\\\x']){try{desk.set(k,'1');o.push('SET '+k)}catch(e){o.push('no')}}return o.join()})()"); ok('names that could leave the folder are refused',r=='no,no,no,no,no',r)
    b=await w.E("(()=>{const c=document.getElementById('screen').getBoundingClientRect();return [innerWidth,innerHeight,Math.round(c.width),Math.round(c.height),document.getElementById('help').offsetHeight].join()})()"); print('window',b)
    await w.E("game.save.money=4321;0"); ok('one-player save goes to a file',await w.E("game.persist()") and json.load(open('/tmp/dh_a/saves/xaravgi-save-v2.json'))['money']==4321); await w.E("game.save.money=5;game.persist()"); ok('the one before is kept',json.load(open('/tmp/dh_a/saves/xaravgi-save-v2.json.bak'))['money']==4321)
    # title: closes at once
    await w.E("desk.quit();0"); t=0
    while A.alive() and t<8: await asyncio.sleep(.2); t+=.2
    ok('QUIT GAME closes it',not A.alive(),round(t,1)); w=await A.start(pw); await w.until("!!game.ui.choice",20); o=await w.E("game.ui.choice.opts.join()"); ok('the save is there the next time',o.startswith('CONTINUE'),o); ok('leaving: what it asks',await w.E("(async()=>{const a=await __leaving();const s=game.scene;game.scene='world';game.busy=false;game.ui.choice=null;const b=await __leaving();game.busy=true;const c=await __leaving();game.busy=false;game.scene=s;return [a,b,c].join()})()")=='go,ask,busy')
    A.kill(); await asyncio.sleep(1); w=await A.start(pw)
    # two programs play together, one is closed with the X, and goes on later
    B=P('Bob',9302,'/tmp/dh_b'); L.append(B); v=await B.start(pw); await online(w,'Ann',2); await online(v,'Bob',1); await click(w,'Start a new campaign'); await w.until("document.querySelector('#coop .big span')",8); code=await w.E("document.querySelector('#coop .big span').textContent"); await click(v,'Join a friend'); await v.pg.locator('#coop textarea').first.fill(code); ok('short code',await w.until("__lobby.guys.size===1",15) is not None); await click(w,'Start with these 2'); ok('two programs play',None not in [await q.until("!!game.coop&&!game.coop.stopped",20) for q in(w,v)]); await asyncio.gather(w.E(SKIP),v.E(SKIP)); await asyncio.sleep(2)
    H,G=(A,B) if await w.E("game.coop.host") else (B,A); await H.w.E("game.runScript(async()=>{game.set('fileTest')},'story');0"); await asyncio.sleep(1.5); await H.w.E("desk.quit();0"); t=0
    while H.alive() and t<8: await asyncio.sleep(.2); t+=.2
    ok('the host closes his window',not H.alive(),round(t,1)); f=[sorted(os.listdir(p.home+'/saves')) for p in(A,B)]; print(f[0]); q=[any('fileTest' in open(x).read() for x in glob.glob(p.home+'/saves/daybreak-co-c*-[01].json')) for p in(A,B)]; ok('the campaign is on both PCs, in files',all(q),q)
    x=await H.start(pw); await x.until("!!game.ui.choice",20); await x.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await x.E("__input.up('a')"); await x.until("!document.getElementById('coop').hidden",10); await click(x,'Continue'); ok('Continue finds the friend who stayed',None not in [await q.until("!!game.coop&&!game.coop.stopped",25) for q in(x,G.w)])
    # an update
    H.kill(); G.kill(); await asyncio.sleep(1); s=open(APP+'/Daybreak.html').read(); i=s.index('name="daybreak" content="')+25; s=s[:i]+str(int(time.time()*1000)+9999)+s[s.index('"',i):]; open('/tmp/dh_a/Daybreak.html','w').write(s.replace('<title>Daybreak</title>','<title>Daybreak new</title>',1)); w=await A.start(pw); ok('a newer page is used',await w.E("document.title")=='Daybreak new' and '/tmp/dh_a/' in w.pg.url,w.pg.url); ok('with the same saves',await w.E("game.readSave().money")==5); A.kill(); s=s[:i]+'5'+s[s.index('"',i):]; open('/tmp/dh_a/Daybreak.html','w').write(s); await asyncio.sleep(1); w=await A.start(pw); ok('an older one is not','/tmp/dh_a/' not in w.pg.url,w.pg.url)
if __name__=='__main__': asyncio.run(main())
