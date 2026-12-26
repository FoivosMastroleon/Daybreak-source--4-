# three browser windows opened from a file on disk, connected by codes: python3 test/rtc.py
import asyncio, json, subprocess, os, sys, time
from playwright.async_api import async_playwright
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); H='/tmp/daybreak-rtc.html'
subprocess.run(['npx','esbuild','test/rtc-page.ts','--bundle','--format=iife','--target=es2020','--outfile=/tmp/daybreak-rtc.js','--log-level=warning'],cwd=R,check=True)
open(H,'w').write('<!doctype html><title>t</title><script>'+open('/tmp/daybreak-rtc.js').read().replace('</script','<\\/script')+'</script>')
bad=[]
def ok(n,c,x=''): print(('ok   ' if c else 'FAIL ')+n,x,flush=True); (None if c else bad.append(n))
async def m():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--disable-background-timer-throttling','--disable-renderer-backgrounding'])
        async def pc(file=None):
            q=await (await b.new_context()).new_page(); q.on('pageerror',lambda e: bad.append(str(e)) or print('ERR',e)); await q.goto('file://'+H); q.pid=await q.evaluate('f=>T.boot(f)',file); return q
        async def link(a,c):
            code=await a.evaluate('net.invite("Ann")'); r=await c.evaluate('c=>net.join(c,"Bob")','  hey bro, paste this: '+code[:60]+'\n'+code[60:]); await a.evaluate('c=>net.accept(c)',r['answer']); return code,r
        async def until(q,js,t=15):
            t0=time.time()
            while time.time()-t0<t:
                if await q.evaluate(js): return round(time.time()-t0,1)
                await asyncio.sleep(.1)
            return None
        st=lambda q:q.evaluate('T.state()')
        A,B,C=[await pc() for _ in range(3)]; F=[{'id':q.pid,'name':n} for q,n in ((A,'Ann'),(B,'Bob'),(C,'Cat'))]
        for q in (A,B,C): await q.evaluate('f=>T.start(f)',F)
        code,r=await link(A,B); ok('invite code',len(code)<900,f'{len(code)} letters, answer {len(r["answer"])}; the name inside it: {r["hostName"]}')
        t=await until(B,'s.playable&&s.online().length===2'); ok('two windows play after one code each way',t is not None,f'{t} s')
        await link(A,C); t=await until(B,f'net.how("{C.pid}")==="direct"',20); s=[await st(q) for q in (A,B,C)]; ok('the third one is connected to everybody without more codes',t is not None and all(x['on']==3 for x in s),f'{t} s: '+' / '.join(x['how'] for x in s))
        by={q.pid:q for q in (A,B,C)}; host=[q for q in (A,B,C) if (await st(q))['role']=='host']; ok('one host',len(host)==1); h=host[0]
        await h.evaluate(f's.camp.players["{B.pid}"].money=555;s.camp.shared.flags.ch1Done=true'); t=await until(h,'s.done.rev===s.camp.rev'); await asyncio.sleep(.3); s=[await st(q) for q in (A,B,C)]; ok('a change reaches every PC and is confirmed',t is not None and len({x['camp'] for x in s})==1)
        file=await h.evaluate('key.keyFile()'); rest=[q for q in (A,B,C) if q is not h]; t0=time.time(); await h.context.close()
        while time.time()-t0<20 and not any([await q.evaluate('s.isHost&&s.playable') for q in rest]): await asyncio.sleep(.1)
        await asyncio.sleep(.5)
        s=[await st(q) for q in rest]; ok('the host window is closed: another PC takes over',sorted(x['role'] for x in s)==['guest','host'] and all(json.loads(x['camp'])['players'][B.pid]['money']==555 for x in s),f'{time.time()-t0:.1f} s, term {s[0]["term"]}')
        h2=await pc(file); ok('same key, same person',h2.pid==h.pid); await h2.evaluate('f=>T.start(f)',F); await link(rest[0],h2); t=await until(h2,'s.playable&&s.online().length===3',20); s=[await st(q) for q in rest+[h2]]; ok('the old host comes back with one code and has the newest save',t is not None and len({x['camp'] for x in s})==1 and s[2]['role']=='guest',f'{t} s')
        Z=await pc(); await Z.evaluate('f=>T.start(f)',[{'id':Z.pid,'name':'Zed'},F[0]]); await link(rest[0],Z); await asyncio.sleep(4); z=await st(Z); r0=await st(rest[0]); ok('a stranger with a code gets nothing',not z['play'] and 'ch1Done' not in z['camp'] and 'not-a-founder' in r0['refused'],z['refused'])
        # somebody who copied an invite and pretends to be Bob, without Bob's key
        X=await pc(); await X.evaluate('id=>{Object.defineProperty(key,"id",{value:id})}',B.pid); W=rest[0] if rest[0] is not B else rest[1]; n0=len((await W.evaluate('T.notes'))); await link(W,X); await asyncio.sleep(3); n=(await W.evaluate('T.notes'))[n0:]; ok('pretending to be a founder is noticed',any('wrong-key' in x for x in n),str(n))
        for js,e in (('net.join("hello")','not-a-code'),('net.join("DAYBREAK-xxxx")','broken-code')):
            ok('bad text: '+e, e in await A.evaluate(js+'.then(()=>"",e=>e.message)') if A is not h else e in await rest[0].evaluate(js+'.then(()=>"",e=>e.message)'))
        await b.close()
asyncio.run(m()); print('FAILED: '+'; '.join(bad) if bad else 'ALL OK'); sys.exit(bool(bad))
