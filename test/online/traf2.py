from mt_h import *
import sys
async def f(g):
    await setup(g)
    for m,x,y in [('lantern',6,5),('avenue',20,18),('stadium',10,15)]:
        P(m); P(await g.E("""(([id,px,py])=>{game.loadMap(id,px,py,'down');const w=game.world,t=w.traffic,o=[];game.player.hidden=true;let bad=0;for(let k=0;k<300*30;k++){t.step(1/30,game.player,null,false);const m=Math.max(...t.cars().map(c=>c.stopT));if(m>26){for(let q=0;q<4;q++){for(let z=0;z<30;z++)t.step(1/30,game.player,null,false);o.push(t.junctions.map(j=>'J '+t.light(j,'h')+t.light(j,'v')+' ax '+j.axis+' in '+[...j.in].map(c=>c.id)+' w '+j.wait.h.toFixed(1)+','+j.wait.v.toFixed(1)).join(' ')+'  '+t.cars().map(c=>c.id+c.dir[0]+'@'+(c.x/16).toFixed(1)+','+(c.y/16).toFixed(1)+' '+c.why+(c.turn?'T'+c.turn.dir[0]+c.turn.s.toFixed(0)+'/'+c.turn.len.toFixed(0):'')+(c.plan?.t?'p'+c.plan.t.dir[0]:'')+(c.rev?'R'+c.rev.toFixed(0):'')+(c.off?'o'+c.off:'')+' s'+c.stopT.toFixed(0)+' b'+(c.blockT||0).toFixed(1)).join(' | '))}break}}return o.join('\\n')})("""+repr([m,x,y])+")"))
run(f)
