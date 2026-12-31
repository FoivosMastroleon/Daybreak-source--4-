# a new picture style in the Windows program: asked first, saved, and back at the same spot. In the program from before 8.7 too (it closes, and goes on when it's opened again)
from paths import *
import app1
from app1 import *
EL=APP+'/node_modules/electron/dist/electron'
ST="JSON.stringify([game.save.map,Math.round(game.player.x),Math.round(game.player.y),game.save.money,Math.floor(game.save.time/10),game.save.party[0].level,JSON.stringify(game.save.gearBag),game.scene,localStorage.getItem('xaravgi-gfx')])"
async def play(w):
    await w.until("!!game.ui.choice",60); await w.E("window.__noTips=1;game.ui.choice=null;game.newSave();game.scene='world';game.busy=false;game.set('metGiorgio');game.save.money=777;game.save.party[0].level=12;game.save.gearBag={bat:1,rave:2};game.save.time=1440*3+700;game.loadMap('panorama',30,16,'down');game.fade=game.fadeTarget=0;game.calmT=1e9;0")
async def ask(w,look,yes):
    await w.E("game.busy=false;game.ui.say=game.ui.choice=null;void game.runScript(()=>game.openPause('settings'));0"); await w.until("!!game.pause",10); await w.E(f"game.pause.gfx='{look}';void game.pause.newLook().then(()=>window.BACK=1);window.BACK=0;0"); await w.until("!!game.ui.choice",10); q=await w.E("JSON.stringify([game.ui.say&&(game.ui.say.text||game.ui.say.full),game.ui.choice.opts])"); await w.E(f"(()=>{{const c=game.ui.choice;game.ui.choice=null;if(game.ui.say)game.ui.say=null;c.resolve({0 if yes else 1})}})()"); return q
async def go2(pw,L):
    A=P('New',9311,TMP+'dh_n'); L.append(A); w=await A.start(pw); await play(w); a=await w.E(ST); await w.E("window.MARK=1;0")
    q=await ask(w,'sharp',False); await asyncio.sleep(1); ok('it asks first',"RESTART" in q and 'CANCEL' in q,q); ok('cancel: nothing happens, back in the settings',await w.E("window.MARK===1&&!!game.pause&&game.pause.tab==='settings'&&game.pause.gfx==='cine'&&localStorage.getItem('xaravgi-gfx')===null"))
    await w.E("game.pause.close();0"); await asyncio.sleep(1); a=json.loads(await w.E(ST)); await ask(w,'sharp',True); pg=w.pg
    for _ in range(200):
        try:
            if await pg.evaluate("window.MARK===undefined&&!!window.game&&game.scene==='world'"): break
        except Exception: pass
        await asyncio.sleep(.3)
    b=json.loads(await pg.evaluate(ST)); ok('yes: same window, same spot, same money, new look',a[:8]==b[:8] and b[8]=='sharp',a,b); ok('the note is used up',await pg.evaluate("desk.get('daybreak-resume')===null")); ok('one save file, whole',[f for f in os.listdir(TMP+'dh_n/saves')],os.listdir(TMP+'dh_n/saves')); json.load(open(TMP+'dh_n/saves/xaravgi-save-v2.json')); A.kill(); await asyncio.sleep(1)
    w=await A.start(pw); await w.until("!!game.ui.choice",60); ok('the next normal start shows the title again',await w.E("game.scene")=='title'); ok('and keeps the look',await w.E("localStorage.getItem('xaravgi-gfx')")=='sharp'); A.kill(); await asyncio.sleep(1)
    # the program they have now
    app1.CMD[:]=[EL,TMP+'oldapp']; B=P('Old',9312,TMP+'dh_o'); L.append(B); w=await B.start(pw); await play(w); await asyncio.sleep(.5); a=json.loads(await w.E(ST)); q=await ask(w,'cur',True); ok('the old program says it closes','CLOSE' in q,q); t=0
    while B.alive() and t<15: await asyncio.sleep(.2); t+=.2
    ok('it closes by itself, without a second question',not B.alive(),round(t,1)); await asyncio.sleep(1); w=await B.start(pw); await w.until("game.scene==='world'",60); b=json.loads(await w.E(ST)); ok('opened again: same spot, new look',a[:8]==b[:8] and b[8]=='cur',a,b)
app1.go=go2
import net_h
_ok=net_h.ok; 
def ok(n,v,*a): _ok(n,v,' | '.join(map(str,a)))
if __name__=='__main__': asyncio.run(app1.main())
