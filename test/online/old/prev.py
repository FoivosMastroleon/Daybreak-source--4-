from PIL import Image
O='/home/claude/xaravgi/shots3d/'; W,H=960,704
def im(n,crop=None):
    i=Image.open(O+n+'.jpg').convert('RGB')
    if crop: i=i.crop(crop)
    r=max(W/i.width,H/i.height); i=i.resize((int(i.width*r)+1,int(i.height*r)+1),Image.LANCZOS); x=(i.width-W)//2; y=(i.height-H)//2; return i.crop((x,y,x+W,y+H))
def hud(n):
    i=Image.open(O+n+'.jpg'); w,h=i.size; return (int(w*.036),int(h*.006),int(w*.964),int(h*.927))
L=[im('p_title',hud('p_title')),im('n_ribs'),im('x_n2',hud('x_n2')),im('r_ray'),im('r_port',hud('r_port')),im('moonfight',hud('moonfight'))]
c=Image.new('RGB',(W*3+20,H*2+10),'#0a0b12')
for k,i in enumerate(L): c.paste(i,((k%3)*(W+10),(k//3)*(H+10)))
c.resize((c.width*2//3,c.height*2//3),Image.LANCZOS).save('/home/claude/Xaravgi update preview.jpg',quality=90)
