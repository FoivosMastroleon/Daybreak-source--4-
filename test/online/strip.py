# film strips: run a scene in small steps and paste the pictures side by side
from mt_h import *
from PIL import Image
D='/home/claude/xaravgi/shots3d/'
async def strip(g,name,n,secs,cols=6,crop=(250,150,650,560),before=None,cond=None):
    ims=[]
    for i in range(n):
        if before: await g.E(before)
        await g.E(f"(async()=>{{for(let t=0;t<{secs};t+=1/60){{step(1/60);if(t%0.1<0.017)await W8()}}await W8()}})()")
        await g.shot('_s%d'%i,0.02); ims.append(Image.open(D+'_s%d.jpg'%i).crop(crop))
        if cond and await g.E(cond): break
    w,h=ims[0].size; k=0.62; w2,h2=int(w*k),int(h*k); r=(len(ims)+cols-1)//cols; o=Image.new('RGB',(w2*cols,h2*r))
    for i,x in enumerate(ims): o.paste(x.resize((w2,h2)),((i%cols)*w2,(i//cols)*h2))
    o.save(D+name+'.jpg',quality=88)
