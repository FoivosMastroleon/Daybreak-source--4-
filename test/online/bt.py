import sys; from h import *
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
# drives dialogue/films until quiet; P = list of choices
J="""window.W8=()=>new Promise(r=>setTimeout(r,0));window.T=[];window.pickI=0;
window.quiet=async(max=60)=>{let s=0,still=0;while(s<max){await W8();if(game.cine||game.loading){tap('start',.04);step(.3,1/30);s+=.3;if(game.loading){game.lastTime=performance.now()-33;game.frame(performance.now())}still=0;continue}
 if(game.scene==='brawl'){T.push('FIGHT '+game.brawl.bodies.filter(b=>b.side==='foe').map(b=>b.f.name).join(','));for(const q of game.brawl.bodies)if(q.side==='foe'){q.f.hp=0}for(const q of game.brawl.queue||[])q.hp=0;game.__win=1;step(.3,1/30);s+=.3;still=0;continue}
 if(game.ui.choice){T.push('? '+game.ui.choice.opts.join(' / '));game.ui.choice.idx=pickI;tap('a',.04);step(.2,1/30);s+=.2;still=0;continue}
 if(game.ui.say){const t=game.ui.say.text||game.ui.say.full||'';if(T[T.length-1]!==t)T.push((game.ui.say.who?game.ui.say.who+': ':'')+t);tap('a',.04);step(.12,1/30);s+=.12;still=0;continue}
 step(.2,1/30);s+=.2;if(game.busy||game.fade>0){still=0;continue}if(++still>6)return 'ok'}return 'MAX busy='+game.busy+' scene='+game.scene};0"""
O="game.flag('obj')+' || '+(HOOKS_note())"
async def boot(g):
    await g.go('home',1,5,10,js=C); await g.E("step(1);0"); await g.E(C+"0"); await g.E("step(.2);0"); await g.E(C+"0"); await g.E(J)
    await g.E("window.HOOKS_note=()=>__HOOKS.objNote(game);window.tgt=()=>{const h=game.guideTile();return JSON.stringify(h)+' '+JSON.stringify(game.__lastTarget)};window.fl=(...k)=>{for(const x of k)game.set(x)};0")
async def show(g,tag):
    print('==',tag); print('\n'.join('   '+x for x in await g.E("T.splice(0)"))); print('  OBJ',await g.E(O)); print('  TGT',await g.E("tgt()"),'| map',await g.E("game.save.map+' '+game.player.x+','+game.player.y+' day '+game.day+' h '+game.hour.toFixed(1)"))
