"""그려 둔 컷을 이어 세 장의 영상과 이어보기를 만들고, 반복 이음매를 잰다"""
import subprocess, numpy as np, imageio_ffmpeg
from pathlib import Path
from PIL import Image
H=Path(__file__).resolve().parent;F=H/"결과/f";FF=imageio_ffmpeg.get_ffmpeg_exe()
def load(c):return [np.asarray(Image.open(p).convert("RGB")) for p in sorted((F/c).glob("*.jpg"))]
def write(fr,out):
    p=subprocess.Popen([FF,"-f","rawvideo","-pix_fmt","rgb24","-s","720x800","-r","24","-i","-","-vf","scale=out_range=tv:out_color_matrix=bt709,format=yuv420p","-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-crf","19","-movflags","+faststart","-an","-y","-loglevel","error",str(out)],stdin=subprocess.PIPE)
    for a in fr:p.stdin.write(a.tobytes())
    p.stdin.close();assert p.wait()==0
def melt(a,b,n=12):
    m=[(x*(1-(i+1)/(n+1))+y*((i+1)/(n+1))).astype("uint8") for i,(x,y) in enumerate(zip(a[-n:],b[:n]))];return a[:-n]+m+b[n:]
ch={1:load("ua"),2:melt(load("ub")[:-7],load("uc"),5),3:load("ud")};d=lambda a,b:float(np.abs(a.astype(int)-b).mean())
for n,f in ch.items():
    write(f,H/f"운봉산-{n}장-3D_261231_V0.2.mp4");o=H/"결과/운봉산이야기";o.mkdir(exist_ok=True);write(f[:-72],o/f"s{n}-영상.mp4");write(f[-72:],o/f"s{n}-반복.mp4");Image.fromarray(f[0]).save(o/f"s{n}-처음.webp",quality=90);Image.fromarray(f[-72]).save(o/f"s{n}-끝.webp",quality=90)
    step=np.mean([d(f[i],f[i+1]) for i in range(len(f)-72,len(f)-1)])
    print(f"{n}장 {len(f)}장 {len(f)/24:.1f}초 · 반복 첫 장과 끝 다음 장 차이 {d(f[-1],f[-72]):.2f} (이웃한 두 장 평균 {step:.2f}) · 한 장 사이 가장 큰 변화 {max(d(f[i],f[i+1]) for i in range(len(f)-1)):.2f}")
write(ch[1]+ch[2]+ch[3],H/"운봉산-세장이어보기-3D_261231_V0.2.mp4")
