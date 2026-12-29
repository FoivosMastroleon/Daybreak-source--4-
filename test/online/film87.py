from strip import *
async def f(g):
    E=g.E; await setup(g); await E("window.__noTips=1;game.busy=true;window.DONE=0;__intro(game).then(()=>DONE=1);0")
    # skip to the shot we want by its first words
    for name,word,ts in (('shopA','Flowers in the spring',(1.6,8.2)),):
        for i in range(400):
            c=await E("(async()=>{step(.15,1/30);await 0;return game.cine&&game.cine.caps.length?game.cine.caps[0].text:''})()")
            if c.startswith(word): break
            if await E("game.cine&&game.cine.t>.7"): await E("(async()=>{tap('a',.05);await 0})()")
        print(name,c[:30])
        last=await E("game.cine.t")
        for k,t in enumerate(ts):
            while await E("game.cine.t")<t: await E("(async()=>{step(.1,1/30);await 0})()")
            await g.shot(f'f87_{name}{k}',2,hud=True)
run(f)
