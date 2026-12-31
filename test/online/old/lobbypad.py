# the online window with a controller: move, pick a face, type a name on the screen keyboard
from h import *
bad=[]
def ok(n,v,*a): print('ok  ' if v else 'FAIL',n,*a); v or bad.append(n)
async def f(g):
    await g.E("window.__pause=false;localStorage.setItem('daybreak-name','');0")
    await g.E("window.PB=Array(12).fill(0);window.PADS=[{index:0,id:'USB Gamepad (Vendor: 0079)',mapping:'',connected:true,get buttons(){return PB.map(v=>({pressed:!!v}))},axes:[0,0,0,0,0,0,0,0,0,3.2857]}];navigator.getGamepads=()=>PADS;window.W=ms=>new Promise(r=>setTimeout(r,ms));window.pr=async i=>{PB[i]=1;await W(90);PB[i]=0;await W(90)};window.ar=async v=>{PADS[0].axes[9]=v;await W(90);PADS[0].axes[9]=3.2857;await W(90)};0")
    await g.E("game.openLobby('home');0"); await g.pg.wait_for_timeout(800)
    # this pad: 0=X 1=A 2=B; arrows on axis 9: up -1, right -0.4286, down 0.1429, left 0.7143
    r=await g.E("(async()=>{await ar(0.1429);const a=document.activeElement;return a.tagName+':'+(a.className||'')+':'+(a.textContent||'').slice(0,20)})()"); ok('the arrows move',r.startswith('INPUT') or r.startswith('BUTTON'),r)
    r=await g.E("(async()=>{for(let k=0;k<6;k++){const a=document.activeElement;if(a.tagName==='INPUT')break;await ar(-1)}return document.activeElement.tagName})()"); ok('up to the name box',r=='INPUT',r)
    r=await g.E("(async()=>{await pr(1);await W(100);return !!document.getElementById('osk')})()"); ok('A opens the keyboard',r=='True' or r==True,r)
    await g.pg.screenshot(path='/tmp/osk.png')
    r=await g.E("(async()=>{await ar(0.1429);await pr(1);await ar(-0.4286);await pr(1);await ar(-0.4286);await pr(1);await pr(0);return document.querySelector('#coop input').value+'|'+localStorage.getItem('daybreak-name')})()"); ok('typing with the pad',len(r.split('|')[0])==2 and r.split('|')[0]==r.split('|')[1],r)
    r=await g.E("(async()=>{PB[9]=1;await W(90);PB[9]=0;await W(150);return !!document.getElementById('osk')})()"); ok('Start closes it',r==False,r)
    r=await g.E("(async()=>{await ar(0.1429);const a=document.activeElement;const was=localStorage.getItem('daybreak-face');if(!a.closest('.faces'))return 'not on a face: '+a.className;await ar(-0.4286);await pr(1);await W(200);return was+'->'+localStorage.getItem('daybreak-face')})()"); ok('pick a face',r.endswith('->1') or ('->' in r and r.split('->')[0]!=r.split('->')[1]),r)
    await g.pg.screenshot(path='/tmp/lobbypad.png')
    r=await g.E("(async()=>{const was=game.ui.choice;await pr(2);await W(300);return document.getElementById('coop').hidden})()"); ok('B goes back',r==True,r)
    print('FAILED '+'; '.join(bad) if bad else 'ALL OK')
run(f)
