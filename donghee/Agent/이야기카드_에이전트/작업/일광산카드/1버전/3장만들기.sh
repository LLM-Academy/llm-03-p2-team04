#!/bin/bash
# bash 3장만들기.sh 임시폴더 : 준비 → 240장 그리기 → 영상과 순서그림 → 채점
O=$1; cd "$(dirname "$0")/../../.." || exit 1; V=작업/일광산카드/1버전; W=판/일광산카드1
python $V/준비.py $W || exit 1; cd $W
for a in 0,60 60,120 120,180 180,240; do (N=12 node 그리기.mjs n7 "range=$a" 2>&1 | grep -E "Error" | cut -c1-200)& done; wait
python - "$O" "../../$V" <<'P'
import subprocess,sys,imageio_ffmpeg
from PIL import Image,ImageChops,ImageStat
f=imageio_ffmpeg.get_ffmpeg_exe();O,V=sys.argv[1:];o=V+'/3장-미리보기_261231_V0.1.mp4'
subprocess.run([f,'-y','-loglevel','error','-framerate','24','-i','결과/f/n7/%04d.jpg','-c:v','libx264','-crf','17','-pix_fmt','yuv420p','-movflags','+faststart',o],check=True)
g=lambda i:Image.open(f"결과/f/n7/{i:04d}.jpg").convert("L");v=round(ImageStat.Stat(ImageChops.difference(g(239),g(168))).mean[0],2);open(O+"/seam.txt","w").write(str(v));print("이음매",v)
s=Image.new("RGB",(1800,1500))
for k,i in enumerate((8,40,46,50,54,57,58,60,64,80,120,204)):s.paste(Image.open(f"결과/f/n7/{i:04d}.jpg").resize((450,500)),(k%4*450,k//4*500))
s.save(V+"/3장-순서그림_261231_V0.1.jpg",quality=90);s.save(O+"/a.jpg")
P
cd ../..; node $V/채점_3장.mjs $V/3장-미리보기_261231_V0.1.mp4 "$O" $(cat "$O/seam.txt") 2>&1 | cut -c1-900
