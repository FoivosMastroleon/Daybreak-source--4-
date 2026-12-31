from mt_h import *
async def f(g):
    await setup(g)
    P(await g.E("""(async()=>{const o=[];game.loadMap('moon',22,28,'up');const w=game.world,p=game.player;o.push('lowG '+game.lowG());
      const cr=w.def.objs.filter(q=>q.t==='crack');o.push('cracks '+cr.length);
      let ok=0,n=0;for(const [d,dx,dy,x,y] of [['up',0,-1,21,12],['up',0,-1,22,12],['right',1,0,14,6],['left',-1,0,29,6],['up',0,-1,20,13]]){let X=x,Y=y;if(w.blocked(X,Y,p)){for(let k=0;k<4&&w.blocked(X,Y,p);k++){X-=dx;Y-=dy}}for(const run of [0,1]){at(X,Y,d);await st(.1);__input.down(d);if(run)__input.down('b');let q;for(let k=0;k<3;k++){step(.2,1/30);q=__walk.plan(game);tap('jump',.03);step(2.4,1/30)}__input.up(d);__input.up('b');await st(.3);const dq=Math.hypot(p.px/16-21.5,p.py/16-5.5);n++;if(dq<3.4)ok++;o.push(d+' from '+X+','+Y+(run?' run':'')+' plan '+q.kind+' '+q.d+' now '+(p.px/16).toFixed(1)+','+(p.py/16).toFixed(1)+' dist to bee '+dq.toFixed(1))}}
      o.push('reached '+ok+'/'+n);
      // the way out again
      __input.down('down');step(.2,1/30);tap('jump',.03);step(2.4,1/30);__input.up('down');o.push('out '+(p.px/16).toFixed(1)+','+(p.py/16).toFixed(1));
      // every pit on the island
      let pit=0,over=0;for(let y=1;y<w.h-1;y++)for(let x=2;x<w.w-8;x++){if(w.def.ground[y][x]!=='X'&&w.def.ground[y][x+1]==='X'&&!w.blocked(x,y,p)){let e=x+1;while(e<w.w&&w.def.ground[y][e]==='X')e++;if(e>=w.w-1||e-x>7||w.blocked(e,y,p))continue;pit++;at(x,y,'right');__input.down('right');const q=__walk.plan(game);__input.up('right');if(p.px+8+q.d>e*16)over++;else o.push('pit '+x+','+y+' w'+(e-x-1)+' '+q.kind+' '+q.d)}}o.push('pits '+over+'/'+pit);return o.join('\\n')})()"""))
    await g.E("(()=>{at(21,8,'up');return 0})()"); await g.E("st(.3)"); await g.E("tap('a',.05);0"); await g.E("st(.5)"); P(str(await g.E("(game.ui.say&&game.ui.say.text)+' lastObj '+(game.lastObj&&game.lastObj.t)")))
run(f)
