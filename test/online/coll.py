# fights and running: nobody goes through tables, walls or cars
from mt_h import *
async def f(g):
    await setup(g)
    for m in ['xaravgi','avenue','panorama']:
        await g.go(m,20,20,15)
        info=await g.E("""JSON.stringify(game.world.def.objs.filter(o=>/table|terrace|counter|bench|kiosk|planter|fence/.test(o.t)).slice(0,6).map(o=>[o.t,o.x,o.y]))""")
        print(m,'objs',info)
        for t,x,y in json.loads(info)[:4]:
            # a fight next to it, then run into it from below, above, left, right
            for d,(sx,sy) in {'up':(0,2),'down':(0,-2),'left':(2,0),'right':(-2,0)}.items():
                r=await g.E(f"""(async()=>{{const w=game.world;let X={x}+{sx},Y={y}+{sy};if(w.blocked(X,Y,game.player))return 'skip';at(X,Y,'{d}');step(1/30);
                  window.R=null;game.runScript(async()=>{{window.R=await game.startBattle([['junkie',3]],'TEST',50,[])}},'story');for(let i=0;i<40&&!game.brawl;i++){{step(1/30);await W8()}}
                  const b=game.brawl;if(!b)return 'nofight';b.bodies.filter(q=>q.side==='foe').forEach(q=>{{q.x=b.bx1-8;q.y=b.by1-4;q.ctl='x'}});const me=b.bodies.find(q=>q.ctl==='p1');for(let i=0;i<60&&me.state==='enter';i++){{step(1/30);await W8()}}
                  let bad=0,where='';__input.down('{d}');__input.down('b');for(let i=0;i<70;i++){{step(1/30);if(i%5==0)await W8();if(!b.room(me.x,me.y)){{bad++;where=Math.round(me.x)+','+Math.round(me.y)}}}}__input.up('{d}');__input.up('b');
                  // and a dodge roll into it
                  for(let k=0;k<4;k++){{__input.down('{d}');step(1/30);__input.down('b');step(1/30);__input.up('b');for(let i=0;i<14;i++){{step(1/30);if(!b.room(me.x,me.y)){{bad++;where='roll '+Math.round(me.x)+','+Math.round(me.y)}}}}__input.up('{d}')}}
                  b.outcome='win';b.endT=0;for(let i=0;i<200&&game.brawl;i++){{step(1/30);if(game.ui.say||game.ui.choice)tap('a',.04);if(i%10==0)await W8()}}
                  return bad?('INSIDE x'+bad+' at '+where):'ok'}})()""")
                print(' ',t,x,y,d,r)
                if 'INSIDE' in str(r): bad.append(f'{m} {t} {d}')
    print('FAILED' if bad else 'ALL OK',bad)
bad=[]
run(f)
