import sys; from PIL import Image
out=sys.argv[1]; cols=int(sys.argv[2]); w=int(sys.argv[3]); O='/home/claude/xaravgi/shots3d/'
ims=[Image.open(O+n+'.jpg') for n in sys.argv[4:]]; h=int(w*ims[0].height/ims[0].width); r=-(-len(ims)//cols)
c=Image.new('RGB',(w*cols,h*r)); [c.paste(i.resize((w,h),Image.LANCZOS),((k%cols)*w,(k//cols)*h)) for k,i in enumerate(ims)]; c.save(O+out+'.jpg',quality=88)
