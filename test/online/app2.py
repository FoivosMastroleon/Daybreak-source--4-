# the launcher: a newer game on a (local) server is fetched and started; no server = the game that's here starts
from paths import *
import asyncio, json, os, shutil, subprocess, time, hashlib, glob, threading, http.server, functools
from app1 import P, APP
from net_h import ok, bad
from playwright.async_api import async_playwright
D=TMP+'upsrv'; slow=[0]
class S(http.server.SimpleHTTPRequestHandler):
    def __init__(s,*a,**k): super().__init__(*a,directory=D,**k)
    def log_message(s,*a): pass
    def copyfile(s,src,out):
        while (b:=src.read(200000)): out.write(b); time.sleep(slow[0])
def page(t,extra=''):
    s=open(APP+'/Daybreak.html').read(); i=s.index('name="daybreak" content="')+25; s=s[:i]+str(t)+s[s.index('"',i):]; s=s.replace('content="7.0.1"','content="7.0.2"',1).replace('<title>Daybreak</title>','<title>Daybreak new</title>',1)
    if extra: s=s.replace('<script',extra+'<script',1)
    b=s.encode(); open(D+'/Daybreak.html','wb').write(b); json.dump({'time':t,'version':'7.0.1','game':{'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)},'notes':['Full screen: the picture fills your whole screen','The game now updates itself when you open it','The whole story can be played online with friends','Smoother online play on a bad connection']},open(D+'/latest.json','w'))
async def launcher(p,pw):
    for _ in range(100):
        try: b=await pw.chromium.connect_over_cdp(f'http://127.0.0.1:{p.port}')
        except Exception: await asyncio.sleep(.1); continue
        for c in b.contexts:
            for q in c.pages:
                if 'launcher.html' in q.url: return q
        await b.close(); await asyncio.sleep(.1)
async def till(q,e):
    for _ in range(200):
        if await q.evaluate(e): return
        await asyncio.sleep(.1)
    raise Exception('never: '+e)
async def main():
    shutil.rmtree(D,ignore_errors=True); os.makedirs(D); [shutil.rmtree(d) for d in glob.glob(TMP+'dh_*')]; srv=http.server.ThreadingHTTPServer(('127.0.0.1',18990),S); threading.Thread(target=srv.serve_forever,daemon=True).start(); os.environ['DAYBREAK_UPDATES']='http://127.0.0.1:18990/'
    A=P('Ann',9301,TMP+'dh_a'); T=int(time.time()*1000)
    async with async_playwright() as pw:
        try:
            page(T); slow[0]=.25; t=asyncio.create_task(A.start(pw)); q=await launcher(A,pw); ok('the launcher opens',q is not None); await till(q,"document.getElementById('msg').textContent.includes('Getting')"); await asyncio.sleep(1.5); print(await q.evaluate("document.getElementById('msg').textContent+' | '+Object.keys(launcher)+' '+typeof require")); await q.screenshot(path=TMP+'l1.png')
            await till(q,"document.getElementById('play').style.visibility==='visible'"); print(await q.evaluate("document.getElementById('ver').textContent+' | '+document.getElementById('msg').textContent")); await q.screenshot(path=TMP+'l2.png'); await q.click('#play'); w=await t; ok('the new game starts',await w.E("document.title")=='Daybreak new' and TMP+'dh_a/' in w.pg.url,w.pg.url)
            print('full',await w.E("[document.body.className,innerWidth,innerHeight].join()")); await asyncio.sleep(3); ok('noted as working',json.load(open(TMP+'dh_a/update.json')).get('trying')==0); n=len([x for c in A.b.contexts for x in c.pages]); ok('the launcher is gone',n==1,n)
            await w.E("desk.full(false);0"); await asyncio.sleep(1); print('window',await w.E("[document.body.className,innerWidth,innerHeight].join()")); A.kill(); await asyncio.sleep(1); slow[0]=0
            t0=time.time(); w=await A.start(pw); ok('nothing new: straight on',await w.E("document.title")=='Daybreak new',round(time.time()-t0,1)); A.kill(); await asyncio.sleep(1)
            page(T+5,'<script>throw new Error("broken")</script>'.replace('throw','window.addEventListener=()=>{throw 1};throw'))
            s=open(D+'/Daybreak.html').read()   # a page that never becomes a game
            i=s.index('</title>'); s=s[:i]+'</title></head><body>oops</body></html><!--'+'x'*2000; b=s.encode(); open(D+'/Daybreak.html','wb').write(b); j=json.load(open(D+'/latest.json')); j['game']={'sha256':hashlib.sha256(b).hexdigest(),'size':len(b)}; j['notes']=[]; json.dump(j,open(D+'/latest.json','w'))
            for i in range(2):
                p=asyncio.create_task(A.start(pw)); await asyncio.sleep(9); p.cancel(); A.kill(); await asyncio.sleep(1)
            print(open(TMP+'dh_a/update.json').read()); w=await A.start(pw); ok('a broken version is put away after two tries',await w.E("document.title")=='Daybreak' and TMP+'dh_a/' not in w.pg.url,w.pg.url); A.kill(); await asyncio.sleep(1)
            srv.shutdown(); srv.server_close(); w=await A.start(pw); ok('no server: it starts',await w.E("!!game.player")); A.kill()
        finally: A.kill()
    print('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
if __name__=='__main__': asyncio.run(main())
