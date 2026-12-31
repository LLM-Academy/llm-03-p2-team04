# 원본 음성의 마지막 "짹"만 짧고 낮고 매끈하게 다시 합성한다. 시간 값은 이 원본에만 맞는다.
# 사용: python 꾀꼬리-짹다듬기_261231_V0.1.py 원본.wav 결과.wav   (numpy 필요)
import sys
import wave,numpy as np
def load(f):
    w=wave.open(f);sr=w.getframerate();x=np.frombuffer(w.readframes(w.getnframes()),np.int16).astype(float)/32768
    return sr,x[::w.getnchannels()]
def f0(x,sr,hop=.01,win=.035,lo=150,hi=1300):
    L=int(sr*win);o=[]
    for i in range(0,len(x)-L,int(sr*hop)):
        s=x[i:i+L];r=np.sqrt((s*s).mean());s=s-s.mean();v=0
        if r>.01:
            a=np.correlate(s,s,'full')[L-1:];a=a/a[0]*L/(L-np.arange(L));A,Z=int(sr/hi),int(sr/lo);c=a[A:Z]
            pk=[j for j in range(1,len(c)-1) if c[j]>=c[j-1] and c[j]>=c[j+1] and c[j]>.9*c.max()]
            if pk and c.max()>.5:v=sr/(pk[0]+A)
        o.append((i/sr,r,v))
    return o

sr,x=load(sys.argv[1])
G=[(t+.0175,v) for t,r,v in f0(x,sr,.005) if 3.47<t<3.92 and 560<v<720];ts,vs=map(np.array,zip(*G))
def fit(t,f):   # 배음 크기 최소제곱
    W=int(.016*sr);c=int(t*sr);n=np.arange(-W,W+1);K=int(11000/f);h=np.hanning(2*W+1)
    E=np.exp(2j*np.pi*f*np.outer(n,np.arange(1,K+1))/sr);M=np.hstack([E.real,-E.imag])*h[:,None]
    s=x[c-W:c+W+1]*h;q=np.linalg.lstsq(M,s,rcond=None)[0];return ((s-M@q)**2).sum()/(s**2).sum(),abs(q[:K]+1j*q[K:])
nf=1024;fr=np.arange(nf//2+1)*sr/nf;env=[];T=np.arange(ts[0]+.012,ts[-1]-.02,.005)
for t in T:
    f=np.interp(t,ts,vs);f=min(np.linspace(f*.96,f*1.04,25),key=lambda g:fit(t,g)[0]);_,A=fit(t,f)
    env.append(np.interp(fr,np.arange(1,len(A)+1)*f,np.log(A+1e-5)))
env=np.array(env);k=np.hanning(9);k/=k.sum()    # 시간 방향으로 부드럽게
env=np.array([np.convolve(np.pad(env[:,j],4,'edge'),k,'valid') for j in range(env.shape[1])]).T
D=.21;hop=.0025;fade=.02
def minph(e):
    c=np.fft.irfft(e,nf);c[1:nf//2]*=2;c[nf//2+1:]=0;return np.fft.rfft(c).imag
N=int(D*sr);u=np.arange(N)/sr
f_=500-22*(u/D)+4*np.sin(np.pi*u/D);th=2*np.pi*np.cumsum(f_)/sr
kt=np.arange(0,D+hop,hop);pos=np.interp(kt/D,[0,.35,1],[0,.25,.8])*(len(T)-1)
Ek=np.array([(1-p%1)*env[int(p)]+p%1*env[min(int(p)+1,len(T)-1)] for p in pos]);Pk=np.array([minph(e) for e in Ek])
s=np.zeros(N)
for h in range(1,int(10500/f_.max())+1):
    a=np.array([np.interp(h*np.interp(q,u,f_),fr,e) for q,e in zip(kt,Ek)]);p=np.array([np.interp(h*np.interp(q,u,f_),fr,e) for q,e in zip(kt,Pk)])
    s+=np.exp(np.interp(u,kt,a))*np.cos(h*th+np.interp(u,kt,p))
g=np.ones(N);r1=int(.012*sr);r2=int(.05*sr);g[:r1]=np.sin(np.linspace(0,np.pi/2,r1))**2;g[-r2:]=np.cos(np.linspace(0,np.pi/2,r2))**2;s*=g
c0=int((ts[0]-.012)*sr)              # ㅉ 자음까지는 원본
cons=x[:c0+r1].copy();cons[-r1:]*=np.cos(np.linspace(0,np.pi/2,r1))**2
out=np.zeros(c0+N+int(.25*sr));out[:len(cons)]+=cons;out[c0:c0+N]+=s
seg=x[int(3.5*sr):int(3.85*sr)];ref=np.sqrt((seg**2).mean());mid=out[c0+int(.04*sr):c0+int(.14*sr)]
gain=.8*ref/np.sqrt((mid**2).mean());out[c0:c0+N]=out[c0:c0+N]*gain
p=sys.argv[2]
o=wave.open(p,'wb');o.setnchannels(1);o.setsampwidth(2);o.setframerate(sr);o.writeframes((np.clip(out,-1,1)*32767).astype('<i2').tobytes());o.close()
