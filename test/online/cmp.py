import sys
from PIL import Image
import numpy as np
D='/home/claude/xaravgi/shots3d/'
for a,b in zip(sys.argv[1::2],sys.argv[2::2]):
    x=np.asarray(Image.open(D+a+'.jpg').convert('RGB')).astype(int);y=np.asarray(Image.open(D+b+'.jpg').convert('RGB')).astype(int)
    if x.shape!=y.shape: print(a,b,'SIZE',x.shape,y.shape); continue
    d=np.abs(x-y).max(2); print(a,b,'mean %.2f  >24: %.5f'%(d.mean(),(d>24).mean()))
    Image.fromarray(np.clip(d*4,0,255).astype('uint8')).save(D+'d_'+a+'.jpg')
