# 확정된 산신 목소리를 같은 설정으로 다시 만든다 (Qwen3-TTS, 이 컴퓨터에서 실행)
# 사용: python 산신-목소리만들기_261231_V0.1.py <모델 폴더> <저장 폴더> [산 이름 ...]
# 준비: Python 3.12, pip install qwen-tts==0.1.1 torch transformers==4.57.3 / 메모리 여유 약 4GB
import sys,time,os,torch,soundfile as sf
sys.stdout.reconfigure(encoding='utf-8',line_buffering=True)
from qwen_tts import Qwen3TTSModel
SEED=7
VOICES={  # 산: (대사, 목소리 설명)
'황령산': ('그때 내준 불이 바로 나야, 활활!',
  'A cheerful little boy cartoon character with a warm, slightly husky voice. Proud but kind, playful and lively, chuckling softly. Moderate volume, never fierce. Native standard Seoul Korean.'),
'일광산': ('아… 안녕. 놀라지 마. 오늘은… 안 떨어져. 쿵!',
  'A timid young boy cartoon character with a soft, small, medium-pitched voice, noticeably trembling. Very hesitant and apologetic, long nervous pauses, almost swallowing his words, afraid of scaring the listener. Quiet but clearly pronounced. Never crying, never booming. Native standard Seoul Korean.'),
'운봉산': ('…안녕. 나 여기 있어, 운운!',
  'A shy little child cartoon character speaking in a slow, soft, breathy near-whisper. Fluffy, warm and close, bashful with a tiny smile. Cute, never eerie or ghostly. Native standard Seoul Korean.'),
'구봉산': ('바위 아니야. 엎드린 거야. 꼬북!',
  'An 80-year-old Korean grandfather. Male, elderly, deep low-pitched voice with an aged, raspy, slightly gravelly texture. Warm and kind, speaking slowly to his grandchild with a smile. Clear pronunciation. Native standard Seoul Korean.'),
}
MODEL,OUT=sys.argv[1:3]; only=sys.argv[3:]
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
for n,(text,desc) in VOICES.items():
    f=os.path.join(OUT,n+'.wav')
    if (only and n not in only) or os.path.exists(f): continue
    torch.manual_seed(SEED)
    w,sr=m.generate_voice_design(text=text,language='Korean',instruct=desc,max_new_tokens=150)
    sf.write(f,w[0],sr,subtype='PCM_16'); print(n,f'{len(w[0])/sr:.2f}초')
