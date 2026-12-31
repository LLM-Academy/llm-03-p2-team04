"""앱버전 네 장의 영상을 묶는다: 장마다 새 장면과 전에 만든 영상을 이야기 순서로 부드럽게 겹쳐 하나로 잇고, 끝 장면은 3초 되풀이로 남긴다
   python 일광산-앱버전묶기_261231_V0.1.py <작업 폴더> 그림/일광산이야기"""
import subprocess,sys,pathlib,imageio_ffmpeg
from concurrent.futures import ThreadPoolExecutor
FF=imageio_ffmpeg.get_ffmpeg_exe(); J=pathlib.Path(sys.argv[1]); P=pathlib.Path(sys.argv[2]); O=P/'장면'; O.mkdir(exist_ok=True); X=.7
TAG="setparams=range=tv:colorspace=bt709:color_primaries=bt709:color_trc=bt709"
E=["-color_range","tv","-colorspace","bt709","-color_primaries","bt709","-color_trc","bt709","-c:v","libx264","-preset","slow","-crf","22","-movflags","+faststart","-an"]
def ff(*a): subprocess.run([FF,"-y","-loglevel","error",*map(str,a)],check=True)
# 새 장면은 (컷 이름, 초), 전 영상은 (파일, 시작, 끝). 마지막 컷은 3초 되풀이
S={1:[("l2",3.8),("l4",3.8),("s1-영상",1.6,7),("l5",3)],
   2:[("s2-영상",0,2.65),("m5",2),("s2-영상",3.35,5.6),("m4",3.8),("s2-반복",0,3),("m6",3)],
   3:[("n4",3.4),("s3-영상",0,5),("n6",3.6),("n5",3)],
   4:[("o4",3.8),("s4-영상",2.4,5),("o7",3.8),("s4-반복",0,3),("o5",3)]}
DIP={(2,3),(2,4)} # 두 사람의 앞뒤 모습이 포개지지 않게, 여기서는 어두워졌다가 밝아진다
def make(n):
    a=[];flt=[];D=[]
    for i,c in enumerate(S[n]):
        if len(c)==2:
            assert len(list((J/"결과/f"/c[0]).glob("*.jpg")))==72,c
            a+=["-framerate",24,"-stream_loop",-1,"-t",c[1],"-i",J/"결과/f"/c[0]/"%04d.jpg"]; D.append(c[1]); r="in_range=full"
        else: a+=["-ss",c[1],"-to",c[2],"-i",P/f"{c[0]}.mp4"]; D.append(c[2]-c[1]); r="in_range=tv:in_color_matrix=bt709"
        flt.append(f"[{i}:v]scale=720:800:{r}:out_range=tv:out_color_matrix=bt709,fps=24,format=yuv420p,setsar=1,settb=1/24,setpts=PTS-STARTPTS[v{i}]")
    last="v0"; t=D[0]
    for i in range(1,len(D)):
        # 끝 장면은 겹치는 동안에도 되풀이의 첫 칸부터 흘러, 다 끝나면 되풀이 영상의 처음과 딱 맞는다
        flt.append(f"[{last}][v{i}]xfade=transition={"fadeblack" if (n,i) in DIP else "fade"}:duration={X}:offset={round((t-X)*24)/24:.4f}[x{i}]"); last=f"x{i}"; t=round((t-X)*24)/24+D[i]
    ff(*a,"-filter_complex",";".join(flt)+f";[{last}]format=yuv420p,{TAG}[o]","-map","[o]",*E,O/f"{n}장-앞.mp4")
    ff("-framerate",24,"-i",J/"결과/f"/S[n][-1][0]/"%04d.jpg","-vf","scale=720:800:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,"+TAG,*E,O/f"{n}장-되풀이.mp4")
    ff("-i",O/f"{n}장-앞.mp4","-frames:v",1,"-quality",86,O/f"{n}장-처음.webp"); ff("-i",O/f"{n}장-되풀이.mp4","-frames:v",1,"-quality",86,O/f"{n}장-끝.webp"); return n,round(t,2)
if __name__=="__main__":
    with ThreadPoolExecutor(4) as ex: print(list(ex.map(make,S)))
