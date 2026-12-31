# online: effects of a friend's jumps and punches, voices, dev commands for the host and for the friend
from co21 import two
from net_h import *
async def f(b):
    A,B=await two(b)
    for w in (A,B): await w.E("game.set('seenAvenue');0")
    await warp_all('xaravgi',22,20); await asyncio.sleep(3)
    WATCH="""(()=>{window.FXN=0;const c=()=>{const F=game.r3d&&game.r3d.fx;if(F&&!F.__w){F.__w=1;for(const n of ['hit','dust','wave']){const o=F[n].bind(F);F[n]=(...a)=>{(window.FXL=window.FXL||{})[n]=(FXL[n]||0)+1;return o(...a)}}}};setInterval(c,100)})()"""
    for w in (A,B): await w.E(WATCH)
    for w,o,n in ((A,B,'host'),(B,A,'friend')):
        await o.E("window.FXL={};game.blind=false;0"); await asyncio.sleep(3)
        await o.E("FXL={};0"); await w.E("__input.down('jump');setTimeout(()=>__input.up('jump'),80);0"); t=await o.until("(FXL.dust||0)>=1",12); ok(n+': his friend sees the dust of his jump',t is not None,await o.E("JSON.stringify(FXL)"))
        await o.E("game.blind=true;0")
        # a line of dialogue is heard on both sides
        await w.E("void game.runScript(async()=>{await game.say('Hello there, how is everybody doing tonight?','Honey Bob')},'story');0"); a=await w.until("__voice.is('Honey Bob')",3); c=await o.until("__voice.who==='HONEY BOB'",3); ok(n+': both hear him mumble',a is not None and c is not None,[a,c])
        await w.E("__input.down('a');setTimeout(()=>__input.up('a'),60);0"); await asyncio.sleep(.5); await w.E("__input.down('a');setTimeout(()=>__input.up('a'),60);0"); await w.until("!game.busy",5)
        # dev commands
        m=await w.E("game.save.money"); await w.E("__dev.run(game,'money 500')"); ok(n+': money',await w.until(f"game.save.money>={m}+400",3) is not None)
        await w.E("__dev.run(game,'fly')"); t=await w.until("game.player.flying&&game.flyH>6",8); t2=await o.until("[...game.coop.others.values()][0].b.z>4",5); ok(n+': flies, and his friend sees it',t is not None and t2 is not None,[t,t2]); await w.E("__dev.run(game,'fly')"); ok(n+': and lands',await w.until("!game.player.flying",12) is not None)
        await w.E("__dev.run(game,'moon')"); t=await w.until("game.save.map==='moon'&&!game.busy",12); ok(n+': to the moon',t is not None); await asyncio.sleep(1.5); print('   the other one is in',await o.E("game.save.map"))
        await w.E("__dev.run(game,'moon')"); t=await w.until("game.save.map!=='moon'&&!game.busy",12); ok(n+': and back',t is not None,await w.E("game.save.map")); await asyncio.sleep(2)
        await warp_all('xaravgi',22,20); await asyncio.sleep(2.5)
        await w.E("__dev.run(game,'fight 1')"); ok(n+': a fight',await w.until("game.scene==='brawl'",6) is not None); await asyncio.sleep(.6); await w.E("__dev.run(game,'win')"); ok(n+': won',await w.until("game.scene==='world'",8) is not None); await w.until("!game.busy",6); await asyncio.sleep(1)
    ok('no film while online','ALONE' in str(await A.E("__dev.run(game,'intro')")))
go(f)
