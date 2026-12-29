# the whole cast up close. cast82.py <tag> face|body|back|poses [ids...]   (HTML=path to use another build)
import sys,os,base64,io,asyncio,json
from playwright.async_api import async_playwright
from PIL import Image, ImageDraw
ARGS=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']; D='/home/claude/xaravgi/shots3d/'
tag,kind,ids=sys.argv[1],sys.argv[2],sys.argv[3:]
POSES=[('idle',{}),('walk',{'mode':'walk','phase':1.1}),('run',{'mode':'run','phase':1.57}),('run',{'mode':'run','phase':0.0}),('attack',{'mode':'attack','t':0.2,'dur':0.4}),('guard',{'mode':'guard'}),('sit',{'mode':'idle','sitK':1}),('aim',{'mode':'aim'}),('jump',{'mode':'idle','jump':0.5}),('dodge',{'mode':'dodge','t':0.25,'dur':0.5})]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); c=await b.new_context(viewport={'width':900,'height':660}); await c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(('file:','data:','blob:')) else r.abort())
        await c.add_init_script("window.__noAdapt=window.__keepPicture=true"); pg=await c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.goto('file://'+os.environ.get('HTML','/home/claude/xaravgi/dist/index.html')); await pg.wait_for_function('!!window.game && !!game.player',timeout=90000); await pg.evaluate('window.__pause=true;0')
        L=ids or await pg.evaluate("Object.keys(LOOKS).filter(k=>1)")
        if not ids: print(len(L),' '.join(L))
        async def shot(i,k,yaw,pose,big):
            u=await pg.evaluate(f"(()=>{{let id={json.dumps(i)},lk;if(id.startsWith('g:'))lk={{...game.playerLook(),gearKey:id.slice(2)}};else if(id.startsWith('w:')){{lk={{...game.playerLook()}};for(const q of id.slice(2).split('+')){{const [k,v]=q.split('=');lk[k]=k==='face'?+v:v}}}}else if(id.startsWith('o:'))lk={{...game.playerLook(),outfit:id.slice(2)}};else if(id.startsWith('f:'))lk={{...game.playerLook(),face:+id.slice(2)}};else lk=id==='player'?game.playerLook():LOOKS[id];return game.r3d.still(lk,id,'{k}',{yaw},{json.dumps(pose)},false,{big})}})()")
            return Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGB')
        T=[]
        for i in L:
            try:
                if kind=='face': T.append((i,await shot(i,'face',-0.35,None,1)))
                elif kind=='side': T.append((i,await shot(i,'face',-1.45,None,1)))
                elif kind=='body': T.append((i,await shot(i,'body',-0.35,None,1)))
                elif kind=='back': T.append((i,await shot(i,'body',2.6,None,1)))
                elif kind=='big': T+=[(i,await shot(i,'body',y,None,2)) for y in (-0.35,-1.5,2.7)]
                elif kind=='head': T+=[(i,await shot(i,'face',y,None,2)) for y in (-0.35,-1.5,2.7)]
                else: T+=[(i+' '+n,await shot(i,'body',-0.7,q,1)) for n,q in POSES]
            except Exception as e: print('ERR',i,str(e)[:200])
        w,h=T[0][1].size; n={'face':8,'side':8,'body':10,'back':10,'big':3,'head':3}.get(kind,len(POSES)); o=Image.new('RGB',(n*w,(len(T)+n-1)//n*h)); d=ImageDraw.Draw(o)
        for q,(i,im) in enumerate(T): o.paste(im,(q%n*w,q//n*h)); d.text((q%n*w+6,q//n*h+4),i,fill='yellow')
        if o.width>2600: o=o.resize((2600,int(o.height*2600/o.width)),Image.LANCZOS)
        o.save(D+f'cast_{kind}_{tag}.jpg',quality=90); print(o.size,errs[:3]); await b.close()
asyncio.run(main())
