# full screen in the program, with a window manager around it
import asyncio, os, shutil, subprocess, json
from app1 import P
from net_h import ok, bad
from playwright.async_api import async_playwright
S="[window.FF,innerWidth,innerHeight,document.getElementById('screen').getBoundingClientRect().width|0,document.getElementById('help').offsetHeight].join()"
async def main():
    shutil.rmtree('/tmp/dh_f',ignore_errors=True); wm=subprocess.Popen(['openbox'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); A=P('Ful',9305,'/tmp/dh_f')
    async with async_playwright() as pw:
        try:
            w=await A.start(pw); await w.E("desk.onFull(v=>{window.FF=v});0"); await asyncio.sleep(1); s=await w.E(S); ok('first start: full screen',s.startswith('true,1280,800'),s)
            await w.E("desk.full(false);0"); await asyncio.sleep(2); s=await w.E(S); ok('off: a window',',800,' not in s,s)
            await w.E("desk.full(true);0"); await asyncio.sleep(1); print(await w.E(S)); await asyncio.sleep(22); subprocess.run(['scrot','-o','/tmp/fs.png']); print(await w.E('outerWidth+"x"+outerHeight')); s=await w.E(S); ok('on again',s.startswith('true,1280,800'),s)
            await w.E("desk.full(false);0"); await asyncio.sleep(2); await w.E("desk.quit();0"); await asyncio.sleep(3); print(open('/tmp/dh_f/window.json').read()); w=await A.start(pw); await asyncio.sleep(1); s=await w.E(S); ok('remembered',',800,' not in s,s)
        finally: A.kill(); wm.kill()
    print('FAILED: '+'; '.join(bad) if bad else 'ALL OK')
asyncio.run(main())
