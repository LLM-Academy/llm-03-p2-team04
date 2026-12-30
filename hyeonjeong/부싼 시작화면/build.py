"""opening.js를 (1) 혼자 열리는 미리보기 (2) 앱 파일 복사본에 넣는다.
사용: python build.py <원본 앱 html> <새 앱 html>   원본은 고치지 않는다."""
import re, sys, json, os, base64
here = os.path.dirname(os.path.abspath(__file__)); src, out = sys.argv[1:3]
if os.path.abspath(src) == os.path.abspath(out): sys.exit("원본과 다른 이름을 써 주세요")
app = open(src, encoding="utf-8", newline="").read(); rd = lambda n: open(os.path.join(here, n), encoding="utf-8").read()
run = rd("runner.js").replace("/*PARTS*/null", rd("sandeul-parts.json")).replace("/*ATLAS*/", "data:image/webp;base64," + base64.b64encode(open(os.path.join(here, "sandeul-parts.webp"), "rb").read()).decode()); js = run + rd("opening.js").replace('"use strict";', "", 1)
def uri(m):
    t = re.search(rf'<script[^>]*data-b="{m[1]}" data-t="([^"]+)">([^<]*)</script>', app); return f"data:{t[1]};base64,{t[2].strip()}"
font = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;700&amp;family=Jua&amp;display=swap">'
page = f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=390,viewport-fit=cover"><title>부싼 시작 화면 미리보기</title>{font}
<style>body{{margin:0;background:#dcedf1;min-height:100vh}}#again{{position:absolute;left:0;top:0;width:390px;height:844px;border:0;background:#e4f5e9;color:#173844;font:400 24px Jua,sans-serif;cursor:pointer}}</style></head><body>
<button id="again">여기서 앱 홈으로 이어져요<br>눌러서 다시 보기</button><script>{re.sub(r"/_blob/(\w+)", uri, js)}</script>
<script>const calm=matchMedia("(prefers-reduced-motion: reduce)").matches,go=()=>window.op=BussanOpening.mount({{mode:"full",locked:true,calm}});document.querySelector("#again").onclick=go;go();</script></body></html>'''
open(os.path.join(here, "부싼-시작화면_261230_V0.1.html"), "w", encoding="utf-8", newline="\n").write(page)

key = '"AyeonIntro":'; a = app.index(key, app.index('})({"AyeonAsk"')) + len(key); intro, b = json.JSONDecoder().raw_decode(app, a)
def swap(s, old, new):
    assert s.count(old) == 1, (s.count(old), old[:70]); return s.replace(old, new)
intro = swap(intro, "<title>아연 앱 켜기</title>", "<title>아연 앱 켜기</title>\n<script>" + js.replace("</", "<\\/") + "</script>")
# 톡 눌러 줘 화면 · 로고 영상 · 세 장면 대신 새 시작 화면을 띄운다
intro = swap(intro, "film: !calm && !gate, gate: gate, calm: calm,", "film: false, gate: false, calm: false,")
intro = swap(intro, "if (gate && !this.wt_) { this.wt_ = true; net().when(() => this.setState({ go_: true })); }", "if (s.on && !this.bo_ && window.BussanOpening) { this.bo_ = true; setTimeout(() => this.opening(gate, calm), 0); }")
intro = swap(intro, "hello() { this.setState(", '''opening(gate, calm) { const n = net(), first = this.first(); window.BussanOpening.mount({ mode: first ? "full" : "hello", locked: gate, calm: calm, unlock: () => n && n.loud(true), fx: (k) => n && n.fx(k), sound: (k) => n && n.sound(k), onEnd: () => { try { localStorage.setItem("bussan-met", "1"); } catch (e) {} this.setState(first ? { on: false, op: -1, open: true } : { on: false, op: -1 }); this.componentDidMount(); } }); }
hello() { this.setState(''')
app = app[:a] + json.dumps(intro, ensure_ascii=False).replace("<", "\\u003c") + app[b:]
app = swap(app, "로고 다음에 산들의 이야기가 나와요", "톡 누르면 산들이 다섯 산을 이어 달려요")
open(out, "w", encoding="utf-8", newline="").write(app); print("ok", len(app))
