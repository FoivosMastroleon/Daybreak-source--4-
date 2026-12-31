from mt_h import *
async def f(g):
    await setup(g)
    await g.E("window.fr=async(n)=>{for(let i=0;i<n;i++){game.lastTime=performance.now()-33;game.frame(performance.now());await new Promise(r=>setTimeout(r,0))}};0")
    await g.go('xaravgi',22,24,13)
    await g.E("(async()=>{__input.down('start');await fr(2);__input.up('start');await fr(3);0})()")
    print(await g.E("!!game.pause"))
    await g.E("""(async()=>{game.coop={s:{me:'a',camp:{founders:[{id:'a',name:'Foivos'},{id:'b',name:'Nikos'},{id:'c',name:'Eleni'}],players:{a:{face:0,money:20,respect:3,party:[{level:5,gear:{}}]},b:{face:3,money:80,respect:12,party:[{level:7,gear:{outfit:'leather',eyes:'aviators'}}]},c:{face:4,money:5,respect:0,party:[{level:2,gear:{outfit:'tracksuit',face:'gasmask'}}]}}}}};
      try{game.pause.go('people')}finally{game.coop=null}game.pause.people.sel=1;await fr(30);0})()""")
    await g.pg.screenshot(path='/tmp/pcoop.png')
run(f)
