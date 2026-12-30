#!/bin/bash
# look.sh "query1" "query2" ... : shoots each and tiles them in shots/sheet.png (W, H, SCALE env)
cd "$(dirname "$0")/.."; a=(); i=0; for q in "$@"; do a+=("k$i" "$q" "${W:-1400}" "${H:-800}"); i=$((i+1)); done
timeout 110 node tools/shot.mjs "${a[@]}"; python3 - $i <<P
import sys;from PIL import Image
n=int(sys.argv[1]);a=[Image.open(f'shots/k{k}.png') for k in range(n)];w,h=a[0].size;c=${C:-2} if n>1 else 1;r=-(-n//c)
o=Image.new('RGB',(w*c,h*r));[o.paste(i,(w*(k%c),h*(k//c))) for k,i in enumerate(a)];s=min(1,2000/o.size[0],1900/o.size[1]);o.resize((int(o.size[0]*s),int(o.size[1]*s))).save('shots/sheet.png')
P
