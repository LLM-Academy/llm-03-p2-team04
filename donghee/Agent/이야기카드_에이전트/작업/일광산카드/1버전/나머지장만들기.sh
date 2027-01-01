#!/bin/bash
# bash 나머지장만들기.sh 임시폴더 [장들, 기본 "1 2 4"] : 준비 → 컷 그리기 → 딱 끊어 잇기 → 채점
O=$1; K=${2:-1 2 4}; cd "$(dirname "$0")/../../.." || exit 1; V=작업/일광산카드/1버전; W=판/일광산카드1
python $V/준비.py $W || exit 1; cd $W
g(){ N=8 node 그리기.mjs "$1" "range=$2" 2>&1 | grep -E "Error|멈췄" | cut -c1-200; }
case " $K " in *" 1 "*) (g l2 0,48; g l1 "50,88&mv=1")& (g l4 0,46)& (g l3 "0,60&mv=1")& (g l3 "60,120&mv=1")& wait;; esac
case " $K " in *" 2 "*) (g m1 "0,41&mv=1")& (g m1 "41,82&mv=1")& (g m4 0,66)& (g m6 0,51)& (g m6 51,102)& wait;; esac
case " $K " in *" 4 "*) (g o4 0,54)& (g o7 0,44)& (g o6 0,50)& (g o5 0,72)& wait;; esac
python - "$O" "../../$V" $K <<'P'
import subprocess,sys,shutil,pathlib,imageio_ffmpeg
from PIL import Image,ImageChops,ImageStat
f=imageio_ffmpeg.get_ffmpeg_exe();O,V,*K=sys.argv[1:]
C={"1":[("l2",0,48),("l4",0,46),("l1",50,88),("l3",0,120)],"2":[("m1",0,82),("m4",0,66),("m6",0,102)],"4":[("o4",0,54),("o7",0,44),("o6",0,50),("o5",0,72)]}
for k in K:
    L=[f"결과/f/{c}/{i:04d}.jpg" for c,a,b in C[k] for i in range(a,b)];d=pathlib.Path(O)/f"j{k}";shutil.rmtree(d,ignore_errors=True);d.mkdir()
    for i,p in enumerate(L):shutil.copy(p,d/f"{i:04d}.jpg")
    subprocess.run([f,'-y','-loglevel','error','-framerate','24','-i',str(d/'%04d.jpg'),'-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',f'{V}/{k}장-미리보기_261231_V0.1.mp4'],check=True)
    h=lambda i:Image.open(L[i]).convert("L");v=round(ImageStat.Stat(ImageChops.difference(h(-1),h(-72))).mean[0],2);open(f"{O}/seam{k}.txt","w").write(f"{v} {len(L)/24:.2f}");print(k,"장 이음매",v,"길이",len(L)/24)
    s=Image.new("RGB",(1800,1500))
    for j in range(12):s.paste(Image.open(L[round((j+.4)*len(L)/12)]).resize((450,500)),(j%4*450,j//4*500))
    s.save(f"{V}/{k}장-순서그림_261231_V0.1.jpg",quality=90)
P
cd ../..; for k in $K; do mkdir -p "$O/g$k"; (node $V/채점_장.mjs $k "$O/g$k" $(cat "$O/seam$k.txt") > "$O/g$k.txt" 2>&1)& done; wait
for k in $K; do echo "== $k장"; cut -c1-420 "$O/g$k.txt"; done
