"""일광산 장면을 그릴 작업 폴더를 만든다. donghee 폴더는 읽기만 한다
   python 일광산-그리기준비_261231_V0.1.py <새 작업 폴더>
   작업 폴더에서: N=20 node 그리기.mjs l1 "mv=1&range=0,70"   (l1 139장, l3 120장, m1 82장, m2 178장, o3 240장. 60~80장씩 나눠 세 개까지 같이 그린다)
   다 그리면: python 일광산-묶기_261231_V0.1.py <작업 폴더>"""
import shutil, sys
from pathlib import Path
if len(sys.argv) != 2: sys.exit(__doc__)
HERE = Path(__file__).resolve().parent; SRC = HERE.parents[1] / "donghee/앱/이야기그림_만들기"; J = Path(sys.argv[1]); J.mkdir(parents=True, exist_ok=True)
for f in [SRC / "그리기.mjs", SRC / "scene.html", *SRC.glob("*.png")]: shutil.copy(f, J)
if not (J / "node_modules").exists(): shutil.copytree(SRC / "node_modules", J / "node_modules")
b = (SRC / "scene.js").read_text(encoding="utf8")
# 장산도 컷 이름에 l m n o를 쓴다. 장산 부분과 장산 그림자 설정(SOFT)을 끈다
for old, new, n in [('const SOFT=/^[lmno]\\d$/.test(q??"")', "const SOFT=false", 1), ('if("lmno".includes(q?.[0])', 'if(false&&"lmno".includes(q?.[0])', 2)]:
    if b.count(old) != n: sys.exit("scene.js가 바뀌었어요. 확인할 곳: " + old)
    b = b.replace(old, new)
i = b.rindex('await fetch("/done",{method:"POST"});')
add = "\n".join((HERE / f"일광산-{x}_261229_V0.1.js").read_text(encoding="utf8") for x in ("인물후보", "꼬마번개", "장면"))
(J / "scene.js").write_text(b[:i] + add + "\n" + b[i:], encoding="utf8"); print("준비 끝:", J)
