"""every thing on every map that shows the Y button: press it, and see that something happens"""
import sys,json; sys.path.insert(0,'/home/claude')
from mt_h import *
async def f(g):
    await setup(g)
    maps=json.loads(await g.E("JSON.stringify(Object.keys(game.maps))"))
    if len(sys.argv)>1: maps=[m for m in maps if m in sys.argv[1:]]
    await g.E("""window.audit=async()=>{const w=game.world,out=[],seen={};
      const L=w.def.objs.map(o=>({o,x:o.x,y:o.y,W:(o.w||objSize(o).w),H:(o.h||objSize(o).h)}));
      for(const q of L){const key=q.o.t+(q.o.text||'');if((seen[key]||0)>=2)continue;let done=false,shown=false;
        const spots=[];for(let i=0;i<q.W;i++){spots.push([q.x+i,q.y+q.H,'up'],[q.x+i,q.y-1,'down'])}for(let j=0;j<q.H;j++){spots.push([q.x-1,q.y+j,'right'],[q.x+q.W,q.y+j,'left'])}
        for(const [x,y,d] of spots){if(x<0||y<0||x>=w.w||y>=w.h||w.blocked(x,y,game.player)||w.warpTiles.has(x+','+y))continue;
          for(const e of w.ents)if(!e.hidden&&Math.hypot(e.x-x,e.y-y)<4)e.hidden=true;
          at(x,y,d);game.busy=false;const a=game.findAct();if(!a)continue;const k=objSize(q.o);
          if(Math.abs(a.x-(q.x+q.W/2)*16)>q.W*8+10||Math.abs(a.y-(q.y+q.H/2)*16)>q.H*8+12)continue;if(['Get in','Steal','Pick up'].includes(a.verb))continue;
          shown=true;seen[key]=(seen[key]||0)+1;
          const b=JSON.stringify([game.save.bag,game.save.money,game.save.map,game.save.flags,Math.round(game.player.px),Math.round(game.player.py)]),n0=game.ui.toasts.length;game.ui.toasts=[];let t='';
          game.lastObj=null;a.run();for(let i=0;i<25&&!t;i++){step(.1,1/30);await W8();if(game.ui.say)t='SAY '+(game.ui.say.text||game.ui.say.full||'').slice(0,60);else if(game.ui.choice)t='MENU '+game.ui.choice.opts.join('/').slice(0,50);else if(__seat.st!=='off')t='SITS';else if(game.fadeTarget>0)t='GOES';else if(game.ui.toasts.length)t='TOAST '+TT();else if(__fish&&__fish.on)t='GAME';else if(game.pause)t='PAUSE';else if(game.scene!=='world')t=game.scene}
          if(!t){const c=JSON.stringify([game.save.bag,game.save.money,game.save.map,game.save.flags,Math.round(game.player.px),Math.round(game.player.py)]);t=c!==b?'CHANGED':'*** NOTHING'}
          out.push(key+' ['+a.verb+'] '+x+','+y+' '+d+': '+t);
          __seatOff&&__seatOff(game);game.ui.say=game.ui.choice=null;game.ui.res=null;game.busy=false;game.waiters=[];game.minis=[];game.fade=game.fadeTarget=0;game.fadeRes=null;if(game.pause)game.pause=null;if(window.__fish)__fish.on=false;done=true;break}
        if(game.save.map!==window.MAP){game.loadMap(window.MAP,2,2,'down');return out.concat('map changed')}
      }
      return out};window.__seatOff=null;0""")
    for m in maps:
        try:
            await g.go(m,3,3,14); await g.E(f"window.MAP='{m}';window.__seatOff=__HOOKS.seatOff;game.save.money=500;0")
            r=await asyncio.wait_for(g.E("audit()"),200); P('== '+m); [P('   '+q) for q in r]
        except Exception as e: P('== '+m+' ERROR '+str(e)[:200])
run(f,gfx='cur',w=900,h=660)
