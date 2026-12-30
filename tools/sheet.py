import sys; from PIL import Image
n=sys.argv[1:]; ims=[Image.open(f'shots/{k}.png').convert('RGB') for k in n]; ims=[m.resize((int(m.width*540/m.height),540)) for m in ims]
c=2 if ims[0].width>600 else 4; w=max(m.width for m in ims)+5; o=Image.new('RGB',(w*c,545*((len(n)+c-1)//c)))
for i,m in enumerate(ims): o.paste(m,((i%c)*w,(i//c)*545))
o.save('shots/sheet.png')
