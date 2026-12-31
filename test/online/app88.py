# the songs in the Windows program itself: unpacked, and playing on the moon
from paths import *
import app87
from app87 import *
async def go3(pw,L):
    A=P('New',9315,TMP+'dh_m'); L.append(A); w=await A.start(pw); await play(w)
    await w.pg.mouse.click(300,300); await w.E("music.unlock();void game.runScript(()=>game.warp('moon',8,14,'down'));0"); t=await w.until("__score.cur&&__score.cur.id==='green'",30); a=await w.E("JSON.stringify([music.ctx&&music.ctx.state,__score.now,__score.cur&&__score.cur.pos()[0]])"); await asyncio.sleep(2); b=await w.E("__score.cur&&__score.cur.pos()[0]"); ok('the moon song plays in the program',t is not None and b>json.loads(a)[2]+1,a,b)
    r=await w.E("(async()=>{const o=[];for(const k in __songs.SONGS){const b=await __score.load(k);o.push([k,b&&Math.abs(b.duration-__songs.SONGS[k].len)<.1])}return JSON.stringify(o)})()"); ok('all five unpack, with the right length','false' not in r and 'null' not in r,r)

app1.go = go3
if __name__=='__main__': asyncio.run(app1.main())
