from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    await g.go('moon',22,13,12,js=C+"game.set('trip',{kind:'moon',ret:{map:'forest',x:23,y:8,dir:'down'},left:-1,got:3,need:3,mission:true});")
    print(await g.E("(()=>{const w=game.world,o=[];for(let y=0;y<15;y++){let s='';for(let x=12;x<34;x++){const i=y*w.w+x;s+=w.def.ground[y][x]==='X'?' ':w.solid[i]?(w.low[i]?'l':'#'):'.';}o.push(s)}return o.join('\\n')})()"))
    P="[game.player.x,game.player.y,+(game.player.jumpT||0).toFixed(2),game.player.moving,game.player.dir,game.busy].join()"
    print(await g.E("[0,1,2,3].map(k=>[game.world.edgeBlocked(22,13-k,'up'),game.world.blocked(22,12-k,game.player)].join()).join(' | ')"))
    r=[]
    for i in range(3):
        await g.E("__input.down('up');step(0.15);"); await g.E("__input.down('jump');step(0.07);__input.up('jump')"); r.append(await g.E(P)); await g.E("__input.up('up');step(2)"); r.append(await g.E(P))
    print(r)
    # jump back
    await g.E("__input.down('down');step(1.5);tap('jump',0.1);__input.up('down');step(2)"); print('back',await g.E(P))
    # every map: can everything that matters be reached on foot from the start?
    print(await g.E("""['forest','dream','moon'].map(m=>{game.loadMap(m,m==='forest'?23:m==='dream'?21:22,m==='forest'?37:28,'up');const w=game.world,s=[[game.player.x,game.player.y]],seen=new Set([s[0].join()]);while(s.length){const [x,y]=s.pop();for(const [a,b,d] of [[1,0,'right'],[-1,0,'left'],[0,1,'down'],[0,-1,'up']]){const k=(x+a)+','+(y+b);if(seen.has(k)||w.blocked(x+a,y+b,game.player)||w.edgeBlocked(x,y,d))continue;seen.add(k);s.push([x+a,y+b])}}
      return m+' start '+game.player.x+','+game.player.y+' reach '+seen.size+' '+w.def.objs.filter(o=>['amanita','wildhive','pigeonking','lander','kiosk','campfire'].includes(o.t)).map(o=>o.t+':'+[[0,2],[1,2],[-1,0],[2,0],[1,0],[0,1],[0,-1],[-1,1],[2,1],[1,1]].filter(([a,b])=>seen.has((o.x+a)+','+(o.y+b))).length).join(' ')}).join('\\n')"""))
    await g.go('dream',30,6,12,js=C); await g.E('step(1)'); await g.shot('w5'); await g.go('moon',37,10,12,js=C); await g.E('step(1)'); await g.shot('w6'); await g.go('moon',22,9,12,js=C); await g.E('step(1)'); await g.shot('w4'); await g.shot('w4b',hud=False)
    for i,(k,m,x,y) in enumerate([('dream','xaravgi',22,20),('moon','avenue',22,12),('dream','panorama',30,20)]):
        await g.E("game.set('trip',null)"); await g.go(m,x,y,15,js=C+(f"Object.assign(__morph,{{kind:'{k}',t:60,max:60,map:'{m}'}});__morph.seed++;")); await g.E('step(1)'); await g.shot('w%d'%(7+i),n=26)
run(f)
