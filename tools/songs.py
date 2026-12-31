# cut, lift only what is too quiet for a game, bring all to the same loudness, encode. python3 master.py
import numpy as np, subprocess, json
from scipy.io import wavfile
from scipy.ndimage import gaussian_filter1d
# from, to (what the file holds), seam (where the loop goes back; after it only the last echo), all in seconds of the original
C={'green':(82.3564,260.05,246.928,140),'losing':(4.6029,351.7,343.172,140),'electro':(90.1336,120.6336,120.1336,128),'nature':(.0169,186.066,186.0169,160),'gaia':(.1266,198.6,187.6266,128)}
LOOP={'losing':164.8886}
def lufs(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr; s=o[o.rindex('Summary'):]; g=lambda k:float(s[s.index(k)+len(k):].split()[0]); return g('I:'),g('Peak:'),g('LRA:')
out={}
for n,(a,b,seam,bpm) in C.items():
    sr,x=wavfile.read(n+'.wav'); y=x[int(round(a*sr)):int(round(b*sr))].astype(np.float64); h=sr//10; m=len(y)//h+1; p=np.pad((y**2).mean(1),(0,m*h-len(y))).reshape(m,h).mean(1); S=10*np.log10(gaussian_filter1d(p,8)+1e-9)
    ref=np.percentile(S,85); up=np.clip((ref-9-S)*(0.72 if n in('green','losing') else 0.6),0,16 if n in('green','losing') else 11); k=int((seam-a)*10); 
    if b-seam>1: up[k:]=up[k]*np.linspace(1,0,len(up)-k)
    if n=='losing': up[:60]*=1
    up=gaussian_filter1d(up,10); g=np.interp(np.arange(len(y)),np.arange(m)*h+h/2,up); y=y*10**(g/20)[:,None]
    f=int(sr*.004); y[:f]*=np.linspace(0,1,f)[:,None]; e=int(sr*(.45 if b-seam<1 else .05)) if n!='nature' else int(sr*.045); y[-e:]*=np.linspace(1,0,e)[:,None]
    wavfile.write('t.wav',sr,y.astype(np.float32)); I,P,L=lufs('t.wav'); G=-16-I
    f=''+str(__import__('pathlib').Path(__file__).resolve().parent.parent)+'/music/'+n+'.webm'; subprocess.run(['ffmpeg','-v','error','-y','-i','t.wav','-af',f'volume={G}dB,aresample=192000,alimiter=level=disabled:limit=0.8:attack=4:release=80,aresample=48000','-c:a','libopus','-b:a','96k','-vbr','on','-application','audio','-map_metadata','-1',f],check=True)
    r=lufs(f); print(n,'lift up to %.1f dB'%up.max(),'| in %.1f LUFS, range %.1f'%(I,L),'| out %.1f LUFS, peak %.1f, range %.1f'%r,'| seam at',round(seam-a,4),'loop from',round(LOOP.get(n,a)-a,4),'len',round(b-a,3))
