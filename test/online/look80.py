import sys
from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.set('seenAvenue');0"); ims=[]
    T=await E("(()=>{const o=game.maps.kormazSt.objs.find(o=>o.t==='tree');return [o.x,o.y]})()"); P(T)
    for n,m,x,y,h in [('night1','xaravgi',19,20,23),('night2','panorama',18,24,23),('dusk','avenue',22,14,19),('dawn','mountain',30,40,7),('under','kormazSt',T[0]+1,T[1]-1,13),('in1','home',4,4,20),('in2','restaurant',6,6,14),('park','panorama',31,33,13),('hill','panorama',20,14,13),('hark','harbor',20,12,16)]:
        await g.go(m,x,y,h); await E("st(.5)"); await g.shot('_w',10 if n=='under' else 2); await g.shot('l_'+n,3); ims.append('l_'+n)
    o=Image.new('RGB',(3*640,((len(ims)+2)//3)*473))
    for i,n in enumerate(ims): o.paste(Image.open(D+n+'.jpg').convert('RGB').resize((640,473)),((i%3)*640,(i//3)*473))
    o.save(D+'look80.jpg',quality=88)
run(f)
