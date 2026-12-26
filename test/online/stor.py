import asyncio, shutil, os, signal, subprocess, time
from playwright.async_api import async_playwright
A=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']
async def m():
    async with async_playwright() as p:
        for how in ('close page','kill browser'):
            for rnd in range(3):
                d='/tmp/prof_%s%d'%(how[:4],rnd); shutil.rmtree(d,ignore_errors=True)
                c=await p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',args=A); await c.route('**/*',lambda r:r.continue_() if r.request.url.startswith('file:') else r.abort())
                pg=await c.new_page(); await pg.goto('file:///home/claude/net_blank.html'); await pg.evaluate("localStorage.setItem('key','first');window.n=0;setInterval(()=>localStorage.setItem('save',String(++n)+'|'+'x'.repeat(9000)),1000);0"); await asyncio.sleep(12)
                last=await pg.evaluate('n')
                if how=='close page':
                    await pg.close(run_before_unload=False); q=await c.new_page(); await q.goto('file:///home/claude/net_blank.html'); r=await q.evaluate("[localStorage.getItem('key'),(localStorage.getItem('save')||'').split('|')[0]]"); await c.close()
                else:
                    subprocess.run(f"pkill -9 -f {d}",shell=True); await asyncio.sleep(1)
                    try: await c.close()
                    except Exception: pass
                    c=await p.chromium.launch_persistent_context(d,executable_path='/usr/bin/google-chrome',args=A); q=await c.new_page(); await q.goto('file:///home/claude/net_blank.html'); r=await q.evaluate("[localStorage.getItem('key'),(localStorage.getItem('save')||'').split('|')[0]]"); await c.close()
                print(how,'last written',last,'found',r,flush=True)
asyncio.run(m())
