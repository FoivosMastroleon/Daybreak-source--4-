# the online window with only a controller: one starts a campaign, the other picks "Join a friend" and types the code on the screen keyboard
from net_h import *
PAD="window.PB=Array(12).fill(0);window.PADS=[{index:0,id:'USB Gamepad (Vendor: 0079)',mapping:'',connected:true,get buttons(){return PB.map(v=>({pressed:!!v}))},axes:[0,0,0,0,0,0,0,0,0,3.2857]}];navigator.getGamepads=()=>PADS;window.W=ms=>new Promise(r=>setTimeout(r,ms));window.pr=async i=>{PB[i]=1;await W(90);PB[i]=0;await W(110)};window.ar=async v=>{PADS[0].axes[9]=v;await W(90);PADS[0].axes[9]=3.2857;await W(110)};window.HAT={up:-1,right:-0.4286,down:0.1429,left:0.7143};0"
# walk the focus to a button by its text, with the arrows only
GOTO="(async t=>{window.PATH=[];const is=()=>{const a=document.activeElement;PATH.push(a.tagName+':'+(a.textContent||'').trim().slice(0,12));return a&&a.tagName==='BUTTON'&&a.textContent.trim().startsWith(t)};for(let k=0;k<12;k++){if(is())return k;for(const d of['left','right','right','left']){await ar(HAT[d]);if(is())return k}await ar(HAT.down)}return -1})"
ROWS=['1234567890','QWERTYUIOP','ASDFGHJKL-','ZXCVBNM_.@']
def moves(word):
    r,c,out=1,0,[]
    for ch in word:
        R=next(i for i,row in enumerate(ROWS) if ch in row); C=ROWS[R].index(ch)
        out+=['up' if R<r else 'down']*abs(R-r); out+=['right' if C>c else 'left']*abs(C-c); out.append('A'); r,c=R,C
    return out
async def f(b):
    A,B=await asyncio.gather(*[game(b,n) for n in('Ann','Bob')])
    for w in(A,B): await w.E(PAD); await w.E("window.__pause=false;localStorage.setItem('daybreak-name','');game.openLobby('home');0")
    await asyncio.sleep(1)
    # Ann: name box, keyboard, "ANN"
    r=await A.E("(async()=>{for(let k=0;k<8;k++){if(document.activeElement.tagName==='INPUT')break;await ar(HAT.up)}await pr(1);return !!document.getElementById('osk')})()"); ok('Ann opens the keyboard on the name',r)
    for m in moves('ANN'): await A.E(f"(async()=>{{{'await pr(1)' if m=='A' else 'await ar(HAT.'+m+')'}}})()")
    await A.E("(async()=>{PB[9]=1;await W(90);PB[9]=0;await W(150)})()"); r=await A.E("document.querySelector('#coop input').value"); ok('Ann typed her name',r=='ANN',r)
    await A.E("(async()=>{await ar(HAT.down);await ar(HAT.right);await pr(1);await W(200)})()"); print('Ann face',await A.E("localStorage.getItem('daybreak-face')"),await A.E("JSON.stringify([document.activeElement.outerHTML.slice(0,80),...document.querySelectorAll('#coop button')].map(e=>e.textContent?[e.textContent.trim().slice(0,10),e.disabled,e.getBoundingClientRect().top|0]:e))"))
    k=await A.E(GOTO+"('Start a new campaign')"); ok('Ann gets to "Start a new campaign"',k>=0,[k,await A.E("PATH.join('|')")]); await A.E("pr(1)"); await asyncio.sleep(1.5)
    word=await A.E("(()=>{const e=document.querySelector('#coop .code.big span');return e?e.textContent:''})()"); ok('Ann has a code',len(word)==9 and word[4]=='-',word)
    # Bob: Join a friend, then the code on the screen keyboard
    r=await B.E("(async()=>{for(let k=0;k<8;k++){if(document.activeElement.tagName==='INPUT')break;await ar(HAT.up)}await pr(1);return !!document.getElementById('osk')})()")
    for m in moves('BOB'): await B.E(f"(async()=>{{{'await pr(1)' if m=='A' else 'await ar(HAT.'+m+')'}}})()")
    await B.E("(async()=>{PB[9]=1;await W(90);PB[9]=0;await W(150);await ar(HAT.down);await pr(1);await W(200)})()"); print('Bob',await B.E("document.querySelector('#coop input').value"))
    k=await B.E(GOTO+"('Join a friend')"); ok('Bob gets to "Join a friend"',k>=0,k); await B.E("pr(1)"); await asyncio.sleep(1)
    r=await B.E("(async()=>{for(let k=0;k<10;k++){if(document.activeElement.tagName==='TEXTAREA'&&!document.activeElement.readOnly)break;await ar(HAT.down)}const t=document.activeElement.tagName;await pr(1);return t+':'+!!document.getElementById('osk')})()"); ok('Bob opens the keyboard on the code box',r=='TEXTAREA:true',r)
    for m in moves(word): await B.E(f"(async()=>{{{'await pr(1)' if m=='A' else 'await ar(HAT.'+m+')'}}})()")
    await asyncio.sleep(.6); r=await B.E("JSON.stringify([__lobby.word,__lobby.page,!!document.getElementById('osk'),document.querySelector('#coop').innerText.slice(0,200)])"); print(r)
    ok('Bob\u2019s window looks for Ann\u2019s code',json.loads(r)[0]==word,r)
    ok('the keyboard went away by itself',not json.loads(r)[2])
    await B.pg.screenshot(path='/tmp/lobby2.png')
    r=await B.E("(async()=>{await pr(2);await W(300);await pr(2);await W(300);return document.getElementById('coop').hidden})()"); ok('B backs out',r,r)
if __name__=="__main__": go(f)
