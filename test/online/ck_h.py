from strip import *
ADV="""{const real=performance.now.bind(performance);let vt=real();performance.now=()=>vt;window.adv=async(n,draw=true)=>{const c=game.r3d.comp,o=c.__o||(c.__o=c.render.bind(c));for(let i=0;i<n;i++){c.render=(i===n-1&&draw)?o:()=>{};game.lastTime=vt;vt+=16.667;game.frame(vt);if(i%4===3)await new Promise(r=>setTimeout(r,0))}c.render=o}};0"""
import base64, io
async def pic(g,n,box=(460,280,740,580)):
    d=await g.E(f"(async()=>{{await adv({n});return game.r3d.canvas.toDataURL('image/jpeg',.92)}})()")
    return Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))).crop(box)
def sheet(R,name):
    w,h=R[0][0].size; o=Image.new('RGB',(w*max(map(len,R)),h*len(R)))
    for j,r in enumerate(R):
        for i,x in enumerate(r): o.paste(x,(i*w,j*h))
    o.save(D+name+'.jpg',quality=90)
