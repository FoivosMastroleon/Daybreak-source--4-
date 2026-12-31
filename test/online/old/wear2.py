from h import *
import base64,io,sys; from PIL import Image
async def f(g):
    o=[{'outfit':'tracksuit','gshoes':'sneakers'},{'outfit':'leather','gshoes':'boots'},{'outfit':'leather','back':1},{'outfit':'crewhood'},{'outfit':'crewhood','back':1},{'outfit':'cghood','back':1},{'outfit':'puffer'},{'outfit':'bomber','gshoes':'volts'},{'outfit':'bomber','back':1},{'outfit':'jersey','acc':'cap43'},{'outfit':'jersey','acc':'cap43','back':1},{'outfit':'hivis'},{'outfit':'raincoat','gshoes':'waders'},{'outfit':'raincoat'},{'outfit':'suit','acc':'watch'},{'outfit':'robe','gshoes':'slippers','acc':'crown'},{'outfit':'mail','gshoes':'cowboy'},{'outfit':'varsity','acc':'phones'},{'outfit':'varsity','back':1,'acc':'phones'},{'outfit':'apronArmor'},{'acc':'bucket','gshoes':'waders'},{'acc':'backpack'},{'acc':'backpack','back':1},{'acc':'bandana','outfit':'leather','gshoes':'cowboy'},{'acc':'bandana'},{'acc':'duckchain'},{'acc':'goldchain','outfit':'tracksuit'}]
    ims=[]
    for i,q in enumerate(o):
        yaw=2.7 if q.pop('back',0) else -0.35
        r=await g.E(f"game.r3d.still({{...LOOKS.player,cast:'marmito',gearKey:'z{i}',...{json.dumps(q)}}},'z{i}','body',{yaw})"); ims.append(Image.open(io.BytesIO(base64.b64decode(r.split(',')[1]))))
    w,h=ims[0].size; c=Image.new('RGB',(w*9,h*3)); [c.paste(i,((k%9)*w,(k//9)*h)) for k,i in enumerate(ims)]; c.save(O+'wear2.jpg',quality=88)
run(f)
