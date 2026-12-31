from ck_h import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;0"); await g.go('mountain',20,48,14); await E(ADV)
    await E("game.save.party[0].gear={skin:'sk_ember'};at(12,48,'right');0"); await E("adv(40,false)")
    async def row(name,btn,n,k,pre='0'):
        await E(f"{pre};0"); a=[]
        for b in btn: await E(f"__input.down('{b}');0")
        for i in range(n): a.append(await pic(g,k))
        for b in btn: await E(f"__input.up('{b}');0")
        print(name,await E("JSON.stringify([game.player.px/16,game.player.py/16])"),flush=True); return a
    R=[await row('stand',[],6,10),await row('walk',['right'],6,14),await row('run',['right','run'],6,10),await row('stop',[],6,8),await row('left',['left','run'],6,9),
       await row('up',['up'],6,12),await row('down',['down'],6,12),await row('jump',['right','jump'],6,8)]
    sheet(R,'ck_move')
run(f)
