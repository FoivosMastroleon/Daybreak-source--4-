from mt_h import *
async def f(g):
    await setup(g); await g.go('xaravgi',22,20,13)
    P(await g.E("""(async()=>{const R=game.r3d,o=R.shotTick.bind(R);let ts=[];R.shotTick=()=>{const t=performance.now(),n=R.shotQ.length;o();if(n)ts.push(performance.now()-t)};const fr=async n=>{for(let i=0;i<n;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await W8()}};
      await fr(50);const a=ts.length;const mean=ts.reduce((x,y)=>x+y,0)/ts.length;game.save.party[0].gear={outfit:'puffer',acc:'cap',shoes:''};await fr(4);return `ticks ${a}, mean ${mean.toFixed(1)} ms software-rendered, max ${Math.max(...ts).toFixed(0)}, new outfit queued ${R.shotQ.length}, key ${game.playerLook().gearKey}`})()"""))
run(f)
