# every menu, key by key: writes down what the menus did (section, row, choice, save), so two builds can be compared.
#   [HTML=other.html] menus83.py <out.txt> [random keys]
import sys
from strip import *
out=sys.argv[1]; N=int(sys.argv[2]) if len(sys.argv)>2 else 1500
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('xaravgi',17,22,16)
    r=await E("""(async(N)=>{
      let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647; Math.random=rnd; const D0=Date.now(); let tick=0; Date.now=()=>D0-D0%1e6+tick*100;
      game.openLobby=()=>{}; game.fullscreen=()=>{}; HTMLInputElement.prototype.click=function(){}; Element.prototype.requestFullscreen=async()=>{}; window.open=()=>null; navigator.clipboard&&(navigator.clipboard.writeText=async()=>{});
      const re=location.reload; __dev.run(game,'gear');__dev.run(game,'bag'); game.save.money=5000; game.save.party[0].level=12;
      const P=game.save.party,A=JSON.parse(JSON.stringify(P[0])); P.push({...A,arch:'hooligan',name:'TANK',level:7,gear:{}});
      const cv=document.createElement('canvas'); cv.width=1200; cv.height=900; const c=cv.getContext('2d'), hi=game.hiUI; const W=()=>new Promise(r=>setTimeout(r,0));
      const err=[]; const draw=()=>{ try{ hi.cmds=[]; if(game.pause)game.pause.render(hi); game.ui.render(c,hi); hi.flush(c,5) }catch(e){ err.push(String(e&&e.stack||e).slice(0,300)) } };
      const hash=()=>{ const s=JSON.stringify({p:game.save.party,b:game.save.bag,m:game.save.money,o:game.save.owned,s:game.save.settings,g:game.save.gear,k:game.save.keys}); let h=0; for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0; return h };
      const say=(k)=>{ const p=game.pause,u=game.ui,v=p&&p.inv; T.push([k,p?p.tab+':'+p.focus+':'+(p.idx[p.tab]??0)+':'+(p.page??''):'-',p&&p.tab==='items'&&v?v.tab+'/'+v.sel+'/'+v.scroll+'/'+(v.bar?1:0):'',p&&p.people?p.people.sel+'/'+p.people.scroll:'',p&&p.map?p.map.sel+'/'+(p.map.zoom?1:0)+'/'+(p.map.tracked||''):'',u.choice?u.choice.idx+' of '+u.choice.opts.join('|').slice(0,120):'',u.say?'say':'',game.scene,hash()].join(' ; ')) };
      const T=[]; const key=async k=>{ tick++; __input.down(k); step(.034); __input.up(k); step(.1); await W(); await W(); draw(); say(k) };
      const home=async()=>{ for(let i=0;i<12&&(game.pause||game.ui.active||game.busy);i++){ if(!game.pause&&!game.ui.active){step(.3);await W();continue} tap('b',.04); step(.2); await W() } if(!game.pause){ game.scene='world'; void game.runScript(()=>game.openPause('game')); for(let i=0;i<5;i++){step(.1);await W()} } };
      await home(); say('open');
      // 1: by hand, every section: down through all rows, left and right on each, back up, and the tabs row
      for (const t of ['game','map','items','crew','jobs','people','respect','settings','controls']) { if(!game.pause)await home(); game.pause.go(t); step(.3); await W(); T.push('== '+t); if(t!=='game'){ for(let i=0;i<13;i++){ await key('down'); if(!game.pause)break; await key('right'); await key('left') } if(t==='items')for(let q=0;q<3;q++){ await key('x'); await key('down'); await key('right') } if(t==='map'){ await key('x'); await key('a'); await key('right'); await key('a'); await key('x') } for(let i=0;i<16&&game.pause;i++)await key('up'); } await key('tabr'); await key('tabl'); }
      // 2: a crew member and the skills
      await home(); game.pause.go('crew'); step(.2); for (const k of ['down','a','down','down','a','b','b','down','a','a','down','a','b','up','up','a','a','right','a','b','b']) await key(k);
      T.push('== random');
      let ks=99; const kr=()=>(ks=(ks*16807)%2147483647)/2147483647; const K=['up','down','left','right','up','down','left','right','a','a','x','b','tabl','tabr','y','map','inv','start'];
      for (let i=0;i<N;i++) { if(!game.pause&&!game.ui.choice&&!game.ui.say){ await home(); say('again') } await key(K[Math.floor(kr()*K.length)]); }
      return {T,err:[...new Set(err)]};
    })(NKEYS)""".replace("NKEYS",str(N)))
    open(out,'w').write('\n'.join(r['T'])); P(f"{len(r['T'])} steps, errors while drawing: {r['err'][:4]}")
run(f)
