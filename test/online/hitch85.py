# every slow picture (processor side) in a normal stretch of play, and what it was busy with
import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('ch2Start');0")
    await E("""(()=>{const r=game.r3d,R=r.renderer,gl=R.getContext(),P=WebGL2RenderingContext.prototype;window.HL=[];window.CUR={};
      const wrap=(o,k,n)=>{const f=o[k];if(!f)return;o[k]=function(...a){const t=performance.now();try{return f.apply(this,a)}finally{CUR[n]=(CUR[n]||0)+performance.now()-t}}};
      for(const [k,n] of [['readPixels','READ'],['linkProgram','link'],['getProgramInfoLog','compile'],['getProgramParameter','compile'],['getShaderParameter','compile'],['getUniformLocation','compile'],['getActiveUniform','compile'],['texImage2D','tex'],['texSubImage2D','texsub'],['texStorage2D','texst'],['bufferData','buf'],['generateMipmap','mip']]){const f=P[k];gl[k]=function(...a){const t=performance.now();try{return f.apply(gl,a)}finally{CUR[n]=(CUR[n]||0)+performance.now()-t}}}
      for(const k of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])gl[k]=()=>{};
      wrap(r,'charFor','char');wrap(r,'setWorld','world');wrap(r,'faceCanvas','face');wrap(r,'shotTick','shot');
      const f0=game.frame.bind(game);window.FR=0;window.WH='';game.frame=t=>{CUR={};const a=performance.now();f0(t);const d=performance.now()-a;FR++;HL.push([WH,d,CUR])};return 0})()""")
    async def seg(n,js):
        await E(f"window.WH='{n}';0"); await E(js); r=await E("""(()=>{const L=HL.splice(0),d=L.map(l=>l[1]).sort((a,b)=>a-b);if(!L.length)return 'none';const m=d[d.length>>1];const S=L.map((l,i)=>[i,...l]).filter(l=>l[2]>Math.max(30,m*2.5)).sort((a,b)=>b[2]-a[2]);return L.length+' pictures, median '+m.toFixed(0)+' ms; slow: '+S.length+'  '+S.slice(0,7).map(l=>'#'+l[0]+' '+l[2].toFixed(0)+'ms{'+Object.entries(l[3]).filter(e=>e[1]>2).map(e=>e[0]+' '+e[1].toFixed(0)).join(',')+'}').join('  ')})()"""); print(n+':',r,flush=True)
    RF="for(let i=0;i<%d;i++){game.lastTime=performance.now()-33;game.frame(performance.now());if(i%%5===0)await new Promise(r=>setTimeout(r,0))}"
    await seg('arrive',"(async()=>{game.loadMap('xaravgi',19,20,'down');game.fade=game.fadeTarget=0;game.busy=false;"+RF%130+"})()")
    await seg('walk',"(async()=>{__input.down('right');"+RF%60+"__input.up('right');__input.down('down');"+RF%60+"__input.up('down')})()")
    await seg('talk',"(async()=>{const n=game.world.ents.find(e=>e.def&&!e.hidden&&e.id!=='player');void game.runScript(async()=>{await game.say('x',['hello'],n.look)}).catch(()=>{});"+RF%30+"tap('a',.05);tap('a',.05);tap('a',.05);"+RF%20+"})()")
    await seg('brawl',"(async()=>{game.busy=false;void game.runScript(()=>game.startBattle([['thug',4],['hooligan',4],['thug',4]],'T',50,[]));"+RF%90+"__input.down('x');"+RF%3+"__input.up('x');"+RF%40+"})()")
    await seg('after',"(async()=>{game.brawl&&(game.brawl.outcome='win',game.brawl.endT=0);"+RF%60+"})()")
    await seg('shop',"(async()=>{game.scene='world';game.busy=false;game.loadMap('market',9,9,'up');"+RF%30+"})()")
    await seg('back',"(async()=>{game.loadMap('xaravgi',19,20,'down');"+RF%30+"})()")
    await seg('new area',"(async()=>{game.loadMap('avenue',22,12,'down');"+RF%30+"})()")
    await seg('night',"(async()=>{game.save.time=1380;"+RF%30+"})()")
run(f)
