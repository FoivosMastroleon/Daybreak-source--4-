from mt_h import *
S=[('c1','xaravgi',6,18,12,30),('c2','xaravgi',29,18,12,30),('c3','lantern',20,9,21,34),('c4','hollow',14,8,12,34),('c5','overlook',22,8,12,34),('c6','stadium',25,24,12,40),('c7','stadium',14,26,12,30),('c8','rustworks',32,9,12,36),('c9','rustworks',14,20,12,34),('c10','canal',22,8,12,34),('c11','harbor',30,12,12,38),('c12','harbor',9,9,18,34),('s1','sewers',30,21,12,26),('s2','sewers',62,31,12,26),('s3','sewers',42,29,12,26),('s4','sewers',19,6,12,26)]
async def f(g):
    await setup(g); await g.E("for(const k of ['ch1Done','sewerKey','valve_v1','valve_v2','valve_v3','sewerDone'])game.set(k);game.set('obj','');0")
    for n,m,x,y,h,d in S:
        if sys.argv[1:] and n not in sys.argv[1:]: continue
        await g.go(m,x,y,h,dist=d); await g.E(C+"0"); await g.E("step(.5);game.ui.toasts=[];0"); await g.shot(n,3)
run(f)
