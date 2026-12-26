from PIL import Image
exec(open('/home/claude/prev.py').read().split("L=[")[0])
L=[im('u_hud',hud('u_hud')),im('w_wheel',hud('w_wheel')),im('u_say',hud('u_say')),im('u_game',hud('u_game')),im('u_ctl2',hud('u_ctl2')),im('w_title',hud('w_title'))]
c=Image.new('RGB',(W*3+20,H*2+10),'#0a0b12')
for k,i in enumerate(L): c.paste(i,((k%3)*(W+10),(k//3)*(H+10)))
c.resize((c.width*2//3,c.height*2//3),Image.LANCZOS).save('/home/claude/Daybreak preview.jpg',quality=90)
