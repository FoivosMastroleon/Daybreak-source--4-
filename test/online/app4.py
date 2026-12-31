# the launcher with the real GitHub address: what it finds and says
from paths import *
import asyncio, shutil, sys
from app1 import P
from app2 import launcher
from playwright.async_api import async_playwright
async def main():
    shutil.rmtree(TMP+'dh_g',ignore_errors=True); A=P('Git',9306,TMP+'dh_g'); seen=[]
    async with async_playwright() as pw:
        try:
            t=asyncio.create_task(A.start(pw,sys.argv[1:])); q=await launcher(A,pw)
            try:
                for _ in range(300):
                    m=await q.evaluate("document.getElementById('msg').textContent")
                    if not seen or seen[-1]!=m: seen.append(m)
                    await asyncio.sleep(.03)
            except Exception: pass
            w=await t; print(seen); print('game runs',await w.E("!!game.player"),w.pg.url)
        finally: A.kill()
asyncio.run(main())
