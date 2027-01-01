# 9.1: the controller in your hands and the sound of a street. Names: pad, sound
from radio91 import *
PAD="""(()=>{window.BUZZ=[];window.B=Array.from({length:17},()=>({pressed:false,value:0}));const p={index:0,id:'Xbox Wireless Controller (STANDARD GAMEPAD)',mapping:'standard',connected:true,timestamp:1,axes:[0,0,0,0],buttons:B,vibrationActuator:{type:'dual-rumble',playEffect:(t,o)=>{BUZZ.push([o.strongMagnitude,o.weakMagnitude]);return Promise.resolve('complete')},reset:()=>{window.RESETS=(window.RESETS||0)+1;return Promise.resolve('complete')}}};navigator.getGamepads=()=>[p,null,null,null];0})()"""
TAP="(()=>{B[12].pressed=true;B[12].value=1;setTimeout(()=>{B[12].pressed=false;B[12].value=0},80);0})()"
TOP="BUZZ.reduce((m,q)=>[Math.max(m[0],q[0]),Math.max(m[1],q[1])],[0,0]).map(v=>+v.toFixed(2))"
async def pad(b):
    w=await start(b); await w.E(PAD); await asyncio.sleep(.6); await w.E(TAP); await asyncio.sleep(1)
    async def feel(n,js,lo=.1,hi=1.01,t=.6,after=None):
        await w.E("BUZZ.length=0;0"); await w.E(js); await asyncio.sleep(t); m=await w.E(TOP); ok(n,lo<=max(m)<=hi,(m,await w.E("BUZZ.length")))
    await feel('standing still: nothing','0',0,0); await feel('the picture shakes: a knock','game.shakeT=.4;0',.5)
    await feel('you get hurt','game.save.party[0].hp-=40;0',.4); await feel('and it stops','0',0,0,.5)
    await w.E("BUZZ.length=0;game.save.party[0].hp=150;game.startBattle([['beige',3]],undefined,0,[],{street:true});0"); await w.until("!!game.brawl",8); await asyncio.sleep(1); await w.E("BUZZ.length=0;game.brawl.shake=.3;0"); await asyncio.sleep(.4); m=await w.E(TOP); ok('a hit in a fight',m[0]>=.4,m); await w.E("(()=>{const b=game.brawl;b.outcome='win';b.endT=0;0})()"); await w.until("!game.brawl&&!game.busy",10)
    await w.E("(()=>{const v=game.world.vehicles.find(v=>v.kind==='car'&&!v.ai);window.V=v;v.x=30*16;v.y=10*16;v.dir='right';game.drive=v;0})()"); await asyncio.sleep(.5); await feel('at the wheel: full speed hums','(()=>{window.__d=setInterval(()=>{V.speed=118;V.x=30*16;V.y=10*16},10);0})()',.02,.4); await w.E("clearInterval(__d);V.speed=0;0"); await asyncio.sleep(.3)
    await w.E("game.drive=null;0"); await asyncio.sleep(.3); await w.E("__rumble.M.s=0;localStorage.setItem('daybreak-rumble','0');0"); ok('the switch is in the settings',await w.E("(()=>{const s=document.documentElement.innerHTML;return s.includes(\"'Vibration'\")||s.includes('\"Vibration\"')})()"))
    await w.E("BUZZ.length=0;__input.down('up');0"); await asyncio.sleep(.2); await w.E("__input.up('up');0")
    await w.pg.close()
async def sound(b):
    w=await start(b); await w.pg.mouse.click(5,5); await w.pg.keyboard.press('Shift'); await asyncio.sleep(.5)
    async def at(m,x,y,h,t=2.2): await w.E(f"game.save.time=1440*5+{h}*60;game.loadMap('{m}',{x},{y},'down');0"); await asyncio.sleep(t); return json.loads(await w.E("JSON.stringify({...__ambient.lv,green:__ambient.green,water:__ambient.water,bird:__ambient.sung.bird,on:!!__ambient.c})"))
    a=await at('panorama',20,27,8,4); ok('morning in the park: birds, no crickets',a['bird']>=1 and a['cric']==0,a)
    a=await at('panorama',20,27,23); ok('night in the park: crickets',a['cric']>.3,a); n=a['cric']
    a=await at('avenue',37,10,23); ok('fewer of them on the avenue',a['cric']<n,a)
    a=await at('lake',16,18,13); ok('waves at the lake',a['sea']>.05 or a['water']>.3,a); a=await at('avenue',37,10,13); ok('none on the avenue',a['sea']<.05,a)
    a=await at('home',4,4,23); ok('indoors: quiet',a['cric']==0 and a['sea']==0 and a['wind']==0,a)
    await w.pg.close()
async def f(b):
    if 'sound' not in sys.argv: await pad(b)
    if 'pad' not in sys.argv: await sound(b)
if __name__=='__main__': go(f)
