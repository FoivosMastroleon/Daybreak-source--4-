# every water in the game, photographed: python3 water87.py <tag> [names]
import sys
from strip import *
tag=sys.argv[1]; only=sys.argv[2:]
P=[('canal','canal',26,8,14),('canalN','canal',26,8,22),('harbor','harbor',22,13,14),('harborE','harbor',50,13,18.6),('harborN','harbor',30,13,22.5),('sewers','sewers',34,30,12),('sewers2','sewers',14,20,12),('fount','panorama',30,16,13)]
async def f(g):
    await setup(g); await g.E("window.__noTips=1;0")
    for n,m,x,y,h in P:
        if only and n not in only: continue
        await g.go(m,x,y,h); print(n,await g.E("(()=>{const p=game.player,w=game.world;return [p.x,p.y,w.w,w.h].join()})()")); await g.shot(f'w_{tag}_{n}',5,hud=False)
run(f)
