# all my saves in a file, brought in on an empty PC; older key files; asking before anything is replaced
from co14 import *
async def openlob(w):
    await w.until("!!game.ui.choice",20); await w.E("game.ui.choice.idx=game.ui.choice.opts.indexOf('PLAY ONLINE');__input.down('a');0"); await asyncio.sleep(.1); await w.E("__input.up('a')"); await w.until("!document.getElementById('coop').hidden",10)
async def bring(w,path):
    async with w.pg.expect_file_chooser() as fc: await click(w,'Bring in a file')
    await (await fc.value).set_files(path); await asyncio.sleep(1); return await w.E("document.querySelector('#coop .note')?.textContent")
async def h(b):
    B=[broker(18883)]; await asyncio.sleep(1.5)
    try:
        A,Bo=await asyncio.gather(*[start(b,n) for n in('Ann','Bob')]); await Bo.E("game.save.money=909;game.persist();0"); await online(A,'Ann',2); await online(Bo,'Bob',4); await click(A,'Start a new campaign'); await A.until("document.querySelector('#coop .big span')",8); code=await A.E("document.querySelector('#coop .big span').textContent"); await click(Bo,'Join a friend'); await Bo.pg.locator('#coop textarea').first.fill(code); await A.until("__lobby.guys.size===1",15); await click(A,'Start with these 2'); await Bo.until("!!game.coop&&!game.coop.stopped",20); await asyncio.gather(A.E(SKIP),Bo.E(SKIP)); await A.E("game.runScript(async()=>{game.set('moved')},'story');0"); await asyncio.sleep(3)
        s=await dump(Bo); await Bo.c.close(); Bo=await start(b,'Bob',s); await openlob(Bo); await Bo.shot('m_home',4)
        async with Bo.pg.expect_download() as d: await click(Bo,'Copy my saves to a file')
        await (await d.value).save_as('/tmp/daybreak-saves.json'); j=json.load(open('/tmp/daybreak-saves.json')); print(sorted(j['d'])); await Bo.c.close()
        N=await start(b,'New'); await openlob(N); r=await bring(N,'/tmp/daybreak-saves.json'); ok('brought in',r=='Done: 1 campaign. Your one-player game too.',r); ok('with name, look and game',await N.E("[__lobby.name,__lobby.face,game.readSave().money].join()")=='Bob,4,909'); await click(N,'Continue'); t=[await w.until("!!game.coop&&!game.coop.stopped",25) for w in(A,N)]; ok('the friend who stayed finds him on the new PC',None not in t and await N.E("!!game.flag('moved')"),t)
        # a PC with another player's campaigns: it asks, and no means no
        M=await start(b,'Mia',await dump(A)); await openlob(M); k=await M.E("localStorage.getItem('daybreak-key')"); asked=[]
        async def dlg(d): asked.append(d.message[:40]); await d.dismiss()
        M.pg.on('dialog',dlg); r=await bring(M,'/tmp/daybreak-saves.json'); ok('it asks first, and changes nothing after a no',r=='Nothing was changed.' and len(asked)==1 and k==await M.E("localStorage.getItem('daybreak-key')"),[r,asked]); open('/tmp/x.json','w').write('{"a":1}'); r=await bring(M,'/tmp/x.json'); ok('another file is refused',r=="That isn't a Daybreak file.",r)
        O=await start(b,'Old'); await openlob(O); open('/tmp/k.json','w').write(j['d']['daybreak-key']); r=await bring(O,'/tmp/k.json'); ok('the older key file still works',r=='Done. You are that player now.' and json.loads(await O.E("localStorage.getItem('daybreak-key')"))==json.loads(j['d']['daybreak-key']),r)
    finally: [q.kill() for q in B]
if __name__=='__main__': go(h)
