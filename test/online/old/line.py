# line-up of characters, close up: python3 line.py OUT ; three rows of body + big faces
import sys; from h import *
A=sys.argv[1] if len(sys.argv)>1 else 'line'
async def f(g):
    js="""(async(who,kind)=>{ const r=game.r3d, out=[]; for(const id of who){ let look, key=id; if(id==='marmito') look=game.player.look; else if(id.includes(':')){ const [a,b]=id.split(':'); look=LOOKS[a]; key=b; } else look=LOOKS[id]; if(!look) {out.push(null);continue;} out.push(r.still(look,key,kind)); } return out })"""
    who=['marmito','petar','gioni','badluck','tamaloo','drlove','mom','cop','thymios','stavros','barista:1','suit:2','nerd:2','drunk:3','grandma','courier:4']
    ids=await g.E("Object.keys(LOOKS).join(' ')"); 0
    import base64,io; from PIL import Image
    for kind in ['body','face']:
        r=await g.E(js+f"({json.dumps(who)},'{kind}')"); ims=[Image.open(io.BytesIO(base64.b64decode(x.split(',')[1]))).convert('RGB') for x in r if x]
        w,h=ims[0].size; c=Image.new('RGB',(w*8,h*2)); [c.paste(i,((k%8)*w,(k//8)*h)) for k,i in enumerate(ims)]; c.save(O+A+'_'+kind+'.jpg',quality=90)
run(f)
