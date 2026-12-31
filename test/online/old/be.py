from bt import *
async def f(g):
    await g.go('panorama',30,12,12); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0")
    N=['wolf','bear','cat','hawk','fox','frog','mole','golem']
    mode=sys.argv[1] if len(sys.argv)>1 else 'idle'
    await g.E("""(M)=>{const N=['wolf','bear','cat','hawk','fox','frog','mole','golem'];game.loadMap('panorama',30,13,'down');game.save.time=2*1440+12*60;game.set('obj','');game.world.ents.forEach(e=>e.hidden=true);game.player.hidden=true;game.follower=null;const base=game.world.ents[0];
     N.forEach((n,i)=>{const e=Object.assign(Object.create(Object.getPrototypeOf(base)),{...base,id:'b'+n,hidden:false,def:undefined,look:{beast:n,kind:'dog',skin:n,shirt:'',hair:'',style:''},x:26+i%4*2.4,y:10+Math.floor(i/4)*3});e.px=e.x*16;e.py=e.y*16;e.faceA=1.2+(i%4)*0.35;e.dir='down';e.faceDir='down';e.seat=null;e.sitK=0;e.def=undefined;e.busy=true;if(M==='attack'){e.punchT=.16;e.punchD=.32;e.punchC=1}if(M==='run'){e.gait='run'}game.world.ents.push(e)});return 1}""",mode)
    if mode=='run':
        await g.E("(async()=>{const l=game.world.ents.filter(e=>e.look.beast);for(let i=0;i<8;i++){for(const e of l){e.px+=Math.cos(e.faceA)*2.6;e.py+=Math.sin(e.faceA)*2.6}game.r3d.render?0:0;game.lastTime=performance.now()-33;game.frame(performance.now())}})()")
    await g.shot('be_'+mode,6 if mode!='run' else 1)
    for n in N:
        await g.E("window.__png=(()=>{const c=game.r3d.faceCanvas({beast:'%s',kind:'dog',skin:'%s',shirt:'',hair:'',style:''},'x%s',256);return c.toDataURL('image/png')})();0"%(n,n,n)); import base64; open('/home/claude/xaravgi/shots3d/f_%s.png'%n,'wb').write(base64.b64decode((await g.E('__png')).split(',')[1]))
run(f)
