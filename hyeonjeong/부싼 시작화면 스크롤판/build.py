"""journey.js를 그림까지 담은 미리보기 HTML 한 개로 묶는다.  사용: python build.py
V0.1은 journey.js, V0.2는 dive.js에서 만든다.
기존 '부싼 시작화면' 폴더(산들 달리기)와 아연 앱의 그림은 읽기만 한다."""
import base64, json, os, re
here = os.path.dirname(os.path.abspath(__file__)); old = os.path.join(here, "..", "부싼 시작화면"); app = os.path.join(here, "..", "..", "ayeon", "어플", "부싼앱_261230_V0.4")
def text(*p): return open(os.path.join(*p), encoding="utf-8").read()
def uri(path): return f"data:image/{path.rsplit('.', 1)[1]};base64," + base64.b64encode(open(path, "rb").read()).decode()
pics = json.loads(text(app, "그림", "목록.json"))
def pic(m):
    f = pics[m[1]]; light = os.path.join(app, "그림", "가벼운", os.path.basename(f).replace(".png", ".webp")); return uri(light if os.path.exists(light) else os.path.join(app, f))
run = text(old, "runner.js").replace("/*PARTS*/null", text(old, "sandeul-parts.json")).replace("/*ATLAS*/", uri(os.path.join(old, "sandeul-parts.webp")))
for name, ver in (("journey.js", "V0.1"), ("dive.js", "V0.2")):
    js = re.sub(r"/_blob/(\w+)", pic, run + text(here, name))
    js = js.replace('"/_img/" + n', "{" + ",".join(f'{f[:-5]}:"{uri(os.path.join(here, "그림", f))}"' for f in sorted(os.listdir(os.path.join(here, "그림"))) if f.endswith(".webp")) + "}[n]")
    page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,viewport-fit=cover"><meta name="robots" content="noindex"><title>부싼 스크롤 시작 화면 미리보기</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&amp;family=Jua&amp;display=swap">
<style>body{{margin:0;background:#dcedf1;height:100dvh;overflow:hidden}}#phone{{position:absolute;left:50%;top:50%;width:390px;height:844px;overflow:hidden;border-radius:40px;transform:translate(-50%,-50%) scale(var(--z,1))}}#again{{position:absolute;inset:0;width:100%;border:0;background:#e4f5e9;color:#173844;font:400 24px Jua,sans-serif;cursor:pointer}}</style></head>
<body><div id="phone"><button id="again">여기서 앱 홈으로 이어져요<br>눌러서 다시 보기</button></div><script>{js}</script>
<script>const calm=matchMedia("(prefers-reduced-motion: reduce)").matches||location.search.includes("calm"),host=document.querySelector("#phone"),go=()=>window.op=BussanOpening.mount({{mode:location.search.includes("hello")?"hello":"full",locked:true,calm,host}}),fit=()=>host.style.setProperty("--z",Math.min(innerWidth/390,innerHeight/844));document.querySelector("#again").onclick=go;fit();addEventListener("resize",fit);go();</script></body></html>'''
    out = os.path.join(here, f"부싼-스크롤시작화면_261231_{ver}.html"); open(out, "w", encoding="utf-8", newline="\n").write(page); print(os.path.basename(out), len(page))
