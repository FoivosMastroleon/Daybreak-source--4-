from ck_h import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('mountain',12,48,13); await E(ADV)
    await E("game.set('driveTut');game.set('driveTut2');game.save.party[0].gear={skin:'sk_ember'};0"); R=[]
    B=(430,250,770,610)
    async def film(n,k): return [await pic(g,k,B) for _ in range(n)]
    # motorbike along the road
    r=await E("(async()=>{at(6,50,'right');const v={id:991,color:'#c8302a',ang:0,speed:0,kind:'bike',x:8*16,y:50.6*16};game.world.vehicles.push(v);await adv(2,false);game.enterVehicle(v);return v.kind})()"); print(r)
    await E("__input.down('right');adv(20,false)"); R.append(await film(6,8)); print('bike',await E("JSON.stringify([game.drive&&game.drive.speed])"),flush=True)
    await E("__input.up('right');if(game.drive)game.drive.rider=null;game.drive=null;game.player.hidden=false;at(20,48,'down');adv(10,false)")
    # flying
    await E("game.drugT.coke=game.drugT.lsd=game.drugT.pey=900;at(20,48,'right');__flight.hold=false;__flight.st='off';0"); await E("adv(90,false)"); await E("__input.down('right');0"); R.append(await film(6,16)); print('fly',await E("JSON.stringify([game.flyH,__flight.st])"),flush=True); await E("__input.up('right');game.drugT.coke=game.drugT.lsd=game.drugT.pey=0;__flight.st='off';game.flyH=0;0")
    # bench and swing
    await g.go('xaravgi',15,12,13); await E("game.save.party[0].gear={skin:'sk_ember'};at(15,12,'up');__sit(game,game.world.def.objs.find(o=>o.t==='bench'));0"); a=await film(4,25); print('sit',await E("JSON.stringify([__seat.st,game.player.sitK])"),flush=True); await E("__seat.st='up';__seat.k=1;0"); a+=await film(2,20); R.append(a)
    # a fight
    await g.go('mountain',20,48,13); await E("game.save.party[0].gear={skin:'sk_ember'};void game.runScript(()=>game.startBattle([['thug',3]],undefined,0,[],{street:true}));adv(90,false)"); print('fight',await E("game.scene+' '+!!game.brawl"),flush=True)
    C=(300,200,900,740); a=[]
    for b in ('right','x','x','jump','x','roll'):
        await E(f"__input.down('{b}');adv(6,false)"); await E(f"__input.up('{b}');0"); a.append((await pic(g,3,C)).resize((340,306)).crop((0,-27,340,333)))
    R.append(a); sheet(R,'ck_pose2')
run(f)
