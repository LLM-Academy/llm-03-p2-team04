"""python 모아보기.py 나올것.jpg 줄당수 폭 그림..."""
import sys
from PIL import Image
o,n,w,*f=sys.argv[1:];n,w=int(n),int(w);h=round(w/.9);S=Image.new("RGB",(n*w,-(-len(f)//n)*h),"white")
for i,p in enumerate(f):S.paste(Image.open(p).convert("RGB").resize((w-4,h-4),Image.LANCZOS),(i%n*w,i//n*h))
S.save(o,quality=92)
