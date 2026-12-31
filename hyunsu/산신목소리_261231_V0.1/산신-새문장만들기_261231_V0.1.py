# 확정된 산신 목소리로 새 문장을 말하게 한다 (Qwen3-TTS Voice Clone, 이 컴퓨터에서 실행)
# 사용: python 산신-새문장만들기_261231_V0.1.py <Base 모델 폴더> <저장 폴더> <산 이름> "새 문장" ["새 문장" ...]
# 준비: Python 3.12, pip install qwen-tts==0.1.1 torch transformers==4.57.3 / 메모리 여유 약 4GB
import sys,time,os,re,torch,numpy as np,soundfile as sf
sys.stdout.reconfigure(encoding='utf-8',line_buffering=True)
from qwen_tts import Qwen3TTSModel
SEEDS={'일광산':(3,11,42)}  # 산마다 잘 맞은 시드. 없으면 7부터
HERE=os.path.dirname(os.path.abspath(__file__))
REF={  # 산: (기준 음성, 그 음성의 대사)
'장산': (HERE+'/장산-확정음성_261231_V0.1.wav','잠깐! 여기서부터는 이야기를 듣고 가야해 짹!'),
'황령산': (HERE+'/황령산-확정음성_261231_V0.1.wav','그때 내준 불이 바로 나야, 활활!'),
'일광산': (HERE+'/일광산-확정음성_261231_V0.1.wav','아… 안녕. 놀라지 마. 오늘은… 안 떨어져. 쿵!'),
'운봉산': (HERE+'/운봉산-확정음성_261231_V0.1.wav','…안녕. 나 여기 있어, 운운!'),
'구봉산': (HERE+'/구봉산-확정음성_261231_V0.1.wav','바위 아니야. 엎드린 거야. 꼬북!')}
MODEL,OUT,WHO=sys.argv[1:4]; texts=sys.argv[4:]
if WHO not in REF or not texts: sys.exit('산 이름은 '+', '.join(REF)+' 중 하나, 문장은 하나 이상')
torch.set_num_threads(8); t=time.time()
m=Qwen3TTSModel.from_pretrained(MODEL,device_map='cpu',dtype=torch.bfloat16)
import torch.nn.functional as F
# 큰 본체: 가중치는 원본 bf16로 보관하고 계산할 때만 float32로 펼친다(손실 없음). 작은 부분은 전부 float32.
def lin(self,x): return F.linear(x.float(),self.weight.float(),None if self.bias is None else self.bias.float())
tk=m.model.talker
import types
big=set()
for n_,c in tk.model.named_modules():
    if type(c) is torch.nn.Linear: c.forward=types.MethodType(lin,c); big.add(id(c.weight)); big.add(id(c.bias))
for c in tk.modules():
    if isinstance(c,torch.nn.Embedding): big.add(id(c.weight)); c.register_forward_hook(lambda m_,i,o:o.float())
for p in tk.parameters():
    if id(p) not in big: p.data=p.data.float()
for c in tk.modules():
    for bk,bf in c._buffers.items():
        if bf is not None and bf.is_floating_point(): c._buffers[bk]=bf.float()
m.model.speech_tokenizer.model.float()
print('ready',round(time.time()-t),'s')
m.model.speaker_encoder.float().register_forward_pre_hook(lambda m_,x:tuple(v.float() for v in x))
wav,text0=REF[WHO]
prompt=m.create_voice_clone_prompt(ref_audio=wav,ref_text=text0)
os.makedirs(OUT,exist_ok=True)
def pitch(x,sr):  # 중간 높이(Hz)
    L=int(sr*.04);o=[]
    for k in range(0,len(x)-L,int(sr*.02)):
        q=x[k:k+L]
        if np.sqrt((q*q).mean())<.012: continue
        q=q-q.mean();a=np.correlate(q,q,'full')[L-1:];a=a/a[0]*L/(L-np.arange(L));lo=int(sr/750);c=a[lo:int(sr/90)]
        pk=[j for j in range(1,len(c)-1) if c[j]>=c[j-1] and c[j]>=c[j+1] and c[j]>.88*c.max()]
        if pk and c.max()>.5:o.append(sr/(pk[0]+lo))
    return float(np.median(o)) if o else 0
TAIL=None
if WHO=='황령산':   # "활활"은 확정 음성의 마지막 0.64초를 잘라 쓴다
    x,sr=sf.read(wav); TAIL=x[-int(.64*sr):].copy(); n=int(.01*sr); TAIL[:n]*=np.linspace(0,1,n)
base=pitch(*sf.read(wav))
for i,text in enumerate(texts,1):
    f=os.path.join(OUT,f'{WHO}-새문장{i}.wav')
    if os.path.exists(f): print('이미 있음, 건너뜀:',f); continue
    if TAIL is not None: text=re.sub(r'[\s,~]*활활[!~.]*\s*$','',text)   # "활활"은 AI에게 읽히지 않고 정해 둔 소리를 붙인다
    best=None
    for seed in SEEDS.get(WHO,(7,21,42)):
        torch.manual_seed(seed)
        w,sr=m.generate_voice_clone(text=text,language='Korean',voice_clone_prompt=prompt,max_new_tokens=200)
        x=np.asarray(w[0]);h=pitch(x,sr);q=h/base if base else 1
        if best is None or abs(np.log(max(q,.01)))<best[0]: best=(abs(np.log(max(q,.01))),x,seed,h)
        if .6<q<1.6: break     # 높이가 고른 목소리와 크게 다르면 다시 만든다
    _,x,seed,h=best
    if TAIL is not None:
        n=np.where(np.abs(x)>.015)[0][-1]+1; x=x[:n].copy(); F=min(int(.02*sr),n); x[-F:]*=np.linspace(1,0,F)
        x=np.concatenate([x,np.zeros(int(.12*sr)),TAIL])
    sf.write(f,x,sr,subtype='PCM_16'); print(f,f'{len(x)/sr:.2f}초, 높이 {h:.0f}Hz (고른 목소리 {base:.0f}Hz), 시드 {seed}')
