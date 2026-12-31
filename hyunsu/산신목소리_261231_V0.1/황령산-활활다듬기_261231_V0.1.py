# 황령산 원본 음성에서 "활활"만 0.54초로 줄여 확정 음성을 만든다. 높이와 앞부분은 그대로다.
# 사용: python 황령산-활활다듬기_261231_V0.1.py <산신-목소리만들기로 만든 황령산.wav> <저장할 파일>
import sys,numpy as np,soundfile as sf
def wsola(x,sr,r):
    W=int(.03*sr)//2*2;H=W//2;S=int(.006*sr);w=np.hanning(W+1)[:W];n=int(len(x)*r);y=np.zeros(n+2*W);z=np.zeros(n+2*W);p=None
    for o in range(0,n,H):
        c=int(o/r)
        if p is None: b=0
        else:
            t=x[p+H:p+H+W]
            if len(t)<W: break
            cs=[(np.dot(x[k:k+W],t)/(np.linalg.norm(x[k:k+W])*np.linalg.norm(t)+1e-9),k) for k in range(max(0,c-S),min(len(x)-W,c+S)+1)]
            if not cs: break
            b=max(cs)[1]
        y[o:o+W]+=x[b:b+W]*w;z[o:o+W]+=w;p=b;e=o+W
    y=y[:e];z=z[:e];return np.where(z>.05,y/np.maximum(z,.05),y)
T0,T=2.10,.52   # "활활"이 시작하는 곳(초), 줄인 길이(초)
x,sr=sf.read(sys.argv[1]);c=int(T0*sr);X=int(.01*sr)
y=wsola(x[c-X:],sr,T/(len(x)/sr-T0));F=int(.07*sr);y[-F:]*=np.cos(np.linspace(0,np.pi/2,F))**2
u=np.linspace(0,1,X);o=np.concatenate([x[:c-X],x[c-X:c]*(1-u)+y[:X]*u,y[X:],np.zeros(int(.1*sr))])
sf.write(sys.argv[2],o,sr,subtype='PCM_16')
