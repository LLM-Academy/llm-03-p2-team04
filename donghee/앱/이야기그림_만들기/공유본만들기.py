"""이야기 화면을 팀원에게 보낼 수 있게 묶는다.
   python 공유본만들기.py 이야기페이지_황령산_261228_V0.1.html 공유용_이야기페이지_황령산_261229_V0.1.html
   이야기페이지 폴더에 한 파일짜리 공유본을, 결과/웹에 링크로 올릴 폴더를 만든다."""
import re,base64,json,shutil,sys
from pathlib import Path
if len(sys.argv)!=3: sys.exit(__doc__)
HERE=Path(__file__).resolve().parent;A=HERE.parent;P=A/'이야기페이지';src=(P/sys.argv[1]).read_text(encoding='utf8').replace('src="../그림/','src="그림/')
refs=sorted(set(re.findall(r'src="(그림/[^"]+)"',src)))
meta='<meta name="claude:search" content="산 설화를 네 장의 짧은 3D 영상과 줄글로 읽는 그림책 화면. 카드를 고르고 옆으로 넘기며, 다 읽으면 어디까지 전해지거나 기록에 남은 이야기인지와 출처를 볼 수 있다. 하늘색 바탕의 휴대폰 화면 시안.">'
# 링크용: 파일을 따로 둔다
W=HERE/'결과'/'웹';shutil.rmtree(W,ignore_errors=True);(W/'media').mkdir(parents=True)
names={'처음':'first','영상':'film','반복':'loop','끝':'last','카드':'card','구봉산':'gubong','운봉산':'unbong','일광산':'ilgwang','장산':'jangsan','황령산':'hwangnyeong'}
h=src
for f in refs:
    n=Path(f).name
    for a,b in names.items(): n=n.replace(a,b)
    assert n.isascii(),n
    shutil.copy(A/f,W/'media'/n);h=h.replace(f'src="{f}"',f'src="media/{n}"')
h=h.replace('</title>','</title>\n'+meta,1);(W/'index.html').write_text(h,encoding='utf8')
# 파일용: 한 파일에 모두 넣는다. 영상은 아이폰에서도 열리게 blob으로 바꿔 쓴다
one=src;V={}
for f in refs:
    b=base64.b64encode((A/f).read_bytes()).decode()
    if f.endswith('.mp4'): k=f'v{len(V)}';V[k]=b;one=one.replace(f'src="{f}"',f'data-v="{k}"')
    else: one=one.replace(f'src="{f}"',f'src="data:image/webp;base64,{b}"')
i=one.rindex('<script');one=one[:i]+'<script>{const V='+json.dumps(V)+';for(const v of document.querySelectorAll("video[data-v]")){const b=atob(V[v.dataset.v]);v.src=URL.createObjectURL(new Blob([Uint8Array.from(b,c=>c.charCodeAt(0))],{type:"video/mp4"}))}}</script>\n'+one[i:]
assert '그림/' not in one
o=P/sys.argv[2];o.write_text(one,encoding='utf8');print(o.name,round(o.stat().st_size/1e6,1),'MB',len(V),'영상');print(sorted(p.name for p in (W/'media').iterdir()))
