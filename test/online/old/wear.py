from h import *
import base64,io; from PIL import Image
C="game.busy = false; game.ui.say = game.ui.choice = game.ui.obj = null; game.save.wanted = 0; game.pendingIntro = null;"
async def f(g):
    o=[{}, {'outfit':'tracksuit'},{'outfit':'leather'},{'outfit':'tiedye'},{'outfit':'crewhood'},{'outfit':'helmet'},{'acc':'gasmask'},{'acc':'balaclava'},{'acc':'sailorhat'},{'acc':'rave','gshoes':'boots'},{'acc':'dolphin'},{'acc':'pharaoh','gshoes':'sneakers'},{'acc':'belt'},{'acc':'goldchain','outfit':'leather'},{'outfit':'cghood','acc':'frankshades'},{'outfit':'leather','acc':'gasmask'}]
    ims=[]
    for i,q in enumerate(o):
        for kind,yaw in ([('body',-0.35)] if i not in(3,4,14) else [('body',-0.35),('body',2.6)]):
            r=await g.E(f"game.r3d.still({{...LOOKS.player,cast:'marmito',gearKey:'k{i}',...{json.dumps(q)}}},'w{i}','{kind}',{yaw})"); ims.append(Image.open(io.BytesIO(base64.b64decode(r.split(',')[1]))))
    w,h=ims[0].size; c=Image.new('RGB',(w*10,h*2)); [c.paste(i,((k%10)*w,(k//10)*h)) for k,i in enumerate(ims)]; c.save(O+'wear.jpg',quality=88)
    await g.go('xaravgi',22,20,12,js=C); await g.E("step(1);"+C+"0"); await g.shot('g1')
    await g.go('xaravgi',22,20,12,dist=8,js=C); await g.E("step(1);__input.down('right');step(0.45)"); await g.shot('g2'); await g.E("__input.up('right')")
    # intro film of the new mission
    await g.E("window.__dist=null; game.missionIntro ? 0 : 0"); print(await g.E("Object.keys(game).filter(k=>/intro|cine/i.test(k)).join()+' '+Object.getOwnPropertyNames(Object.getPrototypeOf(game)).filter(k=>/intro|cine|film/i.test(k)).join()"))
    await g.E("game.pendingIntro=null; game.objective('Take the bus to the Parnitha forest and find Thymios, the beekeeper.'); step(0.5);0"); 
    n=0
    for i in range(60):
        await g.E("step(0.5)"); s=await g.E("game.cine&&game.cine.shot3d?game.cine.shot3d.kind+':'+(game.cine.shot3d.who||game.cine.shot3d.look||'')+':'+(game.cine.t||0).toFixed(1):(game.cine?'cine':'')")
        if s and i%4==1 and n<4: n+=1; await g.shot('c%d'%n,hud=True); print(s)
run(f)
