from bt import *
P=lambda s: print(s, flush=True)
async def setup(g):
    await boot(g)
    await g.E("""window.TT=()=>{const r=game.ui.toasts.map(t=>t.text||t.msg||t.s||Object.values(t).find(v=>typeof v==='string'));game.ui.toasts=[];return r.join(' | ')};window.st=async(s)=>{for(let t=0;t<s;t+=.1){step(.1);await W8()}};
      window.at=(x,y,d)=>{const p=game.player;p.x=p.fx=x;p.y=p.fy=y;p.px=x*16;p.py=y*16;p.dir=d;p.faceA=undefined;p.moving=false;p.z=p.zFrom=0};window.ent=id=>game.world.ents.find(e=>e.id===id);
      window.near=(id)=>{const e=ent(id);if(!e)return 'no '+id;for(const [dx,dy,d] of [[0,1,'up'],[1,0,'left'],[-1,0,'right'],[0,-1,'down']])if(!game.world.blocked(e.x+dx,e.y+dy,game.player)){at(e.x+dx,e.y+dy,d);return id+' '+e.x+','+e.y+' hid '+e.hidden}return 'no spot'};
      window.jt=()=>{const t=__HOOKS.jobTarget(game);return 'JOB '+__HOOKS.jobLine(game)+' -> '+JSON.stringify(t)+' giver '+__HOOKS.giverIds(game).includes('juniper')+' '+TT()};
      window.bal=async()=>{let n=0;while(n++<900){step(1/30);await W8();if(!__mt.B.on){if(n>3)return 'done '+n}else{const w=__mt.B.x+__mt.B.v*.35;__input.up('left');__input.up('right');if(w>.06)__input.down('left');else if(w<-.06)__input.down('right')}}return 'TIMEOUT k '+__mt.B.k};0""")
    await g.E("""window.fight=async()=>{const b=game.brawl;if(!b)return;T.push('FIGHT '+b.bodies.filter(q=>q.side==='foe').map(q=>q.f.name).join(','));for(let i=0;i<1500&&game.brawl===b;i++){const m=b.bodies.find(q=>q.ctl==='p1');m.f.hp=Math.max(m.f.hp,80);m.inv=.3;const f=b.bodies.filter(q=>q.side==='foe'&&!q.gone&&q.f.hp>0&&q.state!=='down')[0];if(f){f.f.hp=Math.min(f.f.hp,6);m.x=f.x-9;m.y=f.y;m.dir='right'}tap('a',.05);step(.12);await W8()}};
      window.quiet=async(max=60)=>{let s=0,still=0,last='';while(s<max){await W8();if(game.cine||game.loading){tap('start',.04);step(.3,1/30);s+=.3;if(game.loading){game.lastTime=performance.now()-33;game.frame(performance.now())}still=0;continue}
       if(game.scene==='brawl'){await fight();s+=1;still=0;continue}
       if(game.ui.choice){T.push('? '+game.ui.choice.opts.join(' / '));game.ui.choice.idx=Array.isArray(pickI)?(pickI.length?pickI.shift():0):pickI;tap('a',.04);step(.2,1/30);s+=.2;still=0;continue}
       if(game.ui.say){const t=(game.ui.say.who?game.ui.say.who+': ':'')+(game.ui.say.text||game.ui.say.full||'');if(last!==t)T.push(t);last=t;tap('a',.04);step(.12,1/30);s+=.12;still=0;continue}
       step(.2,1/30);s+=.2;if(game.busy||game.fade>0){still=0;continue}if(++still>6)return 'ok'}return 'MAX busy='+game.busy+' scene='+game.scene};0""")
