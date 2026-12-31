from mt_h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await setup(g)
    r=await g.E("(()=>{const s=JSON.parse(JSON.stringify(game.save));s.party[0].gear={acc:'gasmask',outfit:'leather'};game.resume(s);const q=game.save.party[0].gear;return JSON.stringify(q)})()"); ok('old save: the gas mask moves to the face slot',r=='{"outfit":"leather","face":"gasmask"}',r)
    r=await g.E("(()=>{const q=game.save.party[0].gear;q.eyes='aviators';q.acc='cap43';const l=game.playerLook();return [l.acc,l.eyes,l.fitem].join()})()"); ok('three at once',r=='cap43,aviators,gasmask',r)
    await g.go('xaravgi',22,24,13,js="game.busy=true;"); await g.E("game.r3d&&(game.r3d.zoom=0.3);0"); await g.shot('slots',8)
    r=await g.E("(async()=>{void game.equipMenu(game.save.party[0]);await new Promise(r=>setTimeout(r,300));return (game.ui.choice&&game.ui.choice.opts||[]).join(' / ')})()"); ok('the gear menu has the new slots','GLASSES' in r and 'FACE' in r,r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
