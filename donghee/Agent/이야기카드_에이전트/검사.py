"""완성한 영상과 글이 황령산 기준에 맞는지 잰다. 하나라도 어긋나면 종료 코드 1.
   python 검사.py 장산        여러 산은 이어서 적는다. 비우면 황령산
   python 검사.py 장산 --장 4 --폴더 영상폴더 --글 글.txt     에이전트가 한 장만 검사할 때"""
import argparse, json, re, subprocess, sys
from pathlib import Path
import numpy as np
import imageio_ffmpeg
sys.stdout.reconfigure(encoding="utf-8")
ROOT = Path(__file__).resolve().parents[2]; FF = imageio_ffmpeg.get_ffmpeg_exe()
# 이름: (아래, 위). 황령산 네 장을 잰 값에서 정했다. 길이(앞 영상 + 반복 한 번)와 글자 수는 동희가 정했다 (2026-12-30)
LIMIT = {"모션그래픽 길이(초)": (8, 12), "하이라이트 p95": (175, 220), "채도(%)": (30, 60), "흰색 날아감(%)": (0, .5), "검정 뭉개짐(%)": (0, 10),
         "반복 움직임": (.1, 1.2), "반복 이음매": (0, 1.6), "글자 수": (80, 120), "문장 수": (2, 4)}

VALUES = []

def read(p):
    info = subprocess.run([FF, "-i", str(p)], capture_output=True).stderr.decode("utf8", "ignore")
    size = re.search(r"Video:.*?(\d{3,4}x\d{3,4})", info)[1]; fps = float(re.search(r"([\d.]+) fps", info)[1])
    raw = subprocess.run([FF, "-loglevel", "error", "-i", str(p), "-vf", "scale=360:400", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.uint8).reshape(-1, 400, 360, 3), size, fps

def look(F):
    r = []
    for f in F[::12].astype(float):
        y = f @ [.2126, .7152, .0722]; hi, lo = f.max(-1), f.min(-1)
        r.append((np.percentile(y, 95), ((hi - lo) / np.maximum(hi, 1)).mean() * 100, (y > 250).mean() * 100, (y < 8).mean() * 100))
    return np.mean(r, 0)

def check(mountain, only=None, folder=None, text=None):
    bad = 0
    def say(page, name, v):
        VALUES.append({"장": page, "항목": name, "값": round(float(v), 2), "통과": bool(LIMIT[name][0] <= v <= LIMIT[name][1])})
        nonlocal bad
        a, b = LIMIT[name]; ok = a <= v <= b; bad += not ok
        if not ok: print(f"  고칠 것  {page}장 {name}: {v:.2f} (기준 {a}~{b})")
    print(f"[{mountain}]")
    story = (ROOT / "brand/story/줄글이야기_261228_V0.1.md").read_text(encoding="utf-8")
    part = next((s for s in re.split(r"^## ", story, flags=re.M) if s.startswith(mountain)), "")
    texts = re.findall(r"^\|\*\*\d\..+?\*\*\|(.+?)\|", part, re.M)
    if text: texts = [""] * (only - 1) + [Path(text).read_text(encoding="utf-8").strip()]
    elif len(texts) != 4: print(f"  고칠 것  글이 4장이 아님: {len(texts)}장"); bad += 1
    for n, t in enumerate(texts, 1):
        if only in (None, n):
            say(n, "글자 수", len(t)); say(n, "문장 수", len(re.findall(r"[.?!]", t)))
            if not re.search(r"요[.?!]$", t): print(f"  고칠 것  {n}장 말투: 마지막 문장이 요로 끝나지 않음"); bad += 1
    for n in [only] if only else range(1, 5):
        d = Path(folder) if folder else ROOT / "앱/그림" / f"{mountain}이야기"; files = [d / f"s{n}-{k}" for k in ("영상.mp4", "반복.mp4", "처음.webp", "끝.webp")]
        lost = [f.name for f in files if not f.exists()]
        if lost: print("  고칠 것  없는 파일:", ", ".join(lost)); bad += 1; continue
        (H, s1, f1), (R, s2, f2) = read(files[0]), read(files[1])
        if (s1, s2, f1, f2, len(R)) != ("720x800", "720x800", 24, 24, 72): print(f"  고칠 것  {n}장 규격: {s1} {f1}fps, 반복 {s2} {f2}fps {len(R)}장"); bad += 1
        say(n, "모션그래픽 길이(초)", len(H) / f1 + len(R) / f2); h, r = look(H), look(R); say(n, "하이라이트 p95", h[0])
        for name, i in (("채도(%)", 1), ("흰색 날아감(%)", 2), ("검정 뭉개짐(%)", 3)): say(n, name, h[i]); say(n, name, r[i])
        X = R.astype(np.int16); say(n, "반복 움직임", np.abs(np.diff(X, axis=0)).mean()); say(n, "반복 이음매", np.abs(X[-1] - X[0]).mean())
    print("  통과" if not bad else f"  고칠 것 {bad}개"); return bad

if __name__ == "__main__":
    p = argparse.ArgumentParser(); p.add_argument("산", nargs="*", default=["황령산"]); p.add_argument("--장", type=int); p.add_argument("--폴더"); p.add_argument("--글"); p.add_argument("--표", help="잰 값을 이 JSON 파일에 적는다"); a = p.parse_args()
    bad = sum([check(m, a.장, a.폴더, a.글) for m in a.산])
    if a.표: Path(a.표).write_text(json.dumps(VALUES, ensure_ascii=False), encoding="utf-8")
    sys.exit(1 if bad else 0)
