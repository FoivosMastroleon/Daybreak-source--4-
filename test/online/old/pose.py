from h import *
import base64,io; from PIL import Image
async def f(g):
    P=[('gioni',{'mode':'attack','t':0.15,'dur':0.3,'combo':1}),('player',{'mode':'guard'}),('biker',{'mode':'windup','t':0.2,'dur':.4}),('player',{'mode':'run','phase':1.2}),('mom',{'mode':'walk','phase':1.2}),('kiosk',{'sitK':1,'sitPose':0}),('player',{'sitK':1,'sitPose':2}),('player',{'mode':'ride'}),('yiayia',{'mode':'hurt','t':0.1,'dur':.3}),('player',{'climb':True}),
       ('player',{'fly':1,'flyMove':True}),('drlove',{'mode':'special','t':.3,'dur':.6}),('cop',{'mode':'aim'}),('giorgaras',{'mode':'idle'}),('ferip',{'talk':True}),('party',{'mode':'idle'}),('gymgirl',{'mode':'idle'}),('katina',{'mode':'idle'}),('papadakis',{'talk':True}),('frank',{'mode':'idle'})]
    ims=[]
    for i,(n,p) in enumerate(P):
        l="{...LOOKS.player,cast:'marmito',gearKey:'p'}" if n=='player' else 'LOOKS.'+n
        r=await g.E(f"game.r3d.still({l},'{n}{i}','body',{0.9 if i in(3,4,6,7,10) else -0.5},{json.dumps(p)})"); ims.append(Image.open(io.BytesIO(base64.b64decode(r.split(',')[1]))))
    w,h=ims[0].size; c=Image.new('RGB',(w*10,h*2)); [c.paste(i,((k%10)*w,(k//10)*h)) for k,i in enumerate(ims)]; c.save(O+'pose.jpg',quality=88)
run(f)
