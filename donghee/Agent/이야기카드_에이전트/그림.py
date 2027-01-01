"""python 그림.py 재기 그림.jpg ...       얼굴 밝기(L*)와 머리 잘림을 잰다. 옆에 같은 이름의 json이 있어야 한다
   python 그림.py 차이 a.jpg b.jpg        두 그림의 차이(반복 이음매와 같은 자)
   python 그림.py 모음 나올것.jpg 줄당수 그림 ...
   python 그림.py 앞모습 나올것.jpg 그림자(0|1) 그림 ...
   python 그림.py 장면모음 영상.mp4 나올것.jpg 장수
   python 그림.py 크게 영상.mp4 나올것.jpg      빛과 가장자리를 볼 큰 그림 여섯 장
   python 그림.py 변화 영상.mp4            8분의 1초마다 화면이 얼마나 바뀌는지
   python 그림.py 규격 그림.jpg ...        빈 땅과 명암을 잰다(규격_261231_V0.1.md)
   python 그림.py 멈춤 영상.mp4 초          끝의 그 초(반복)를 뺀 앞부분에서 가장 오래 멈춘 때
   python 그림.py 검은때 영상.mp4          화면이 거의 까만 때가 모두 몇 초인지, 처음 까매지는 때가 몇 초인지
   python 그림.py 잇기 나올것.mp4 영상 ..."""
import json, subprocess, sys
from pathlib import Path
import numpy as np
from PIL import Image
sys.stdout.reconfigure(encoding="utf-8")
cmd, *a = sys.argv[1:]
small = lambda p: np.asarray(Image.open(p).convert("RGB").resize((360, 400))).astype(np.int16)
def sheet(ims, out, n, w=400):
    h = round(w / .9); S = Image.new("RGB", (n * w, -(-len(ims) // n) * h), "white")
    for i, im in enumerate(ims): S.paste(im.convert("RGB").resize((w - 6, h - 6)), (i % n * w, i // n * h))
    S.save(out, quality=88)
if cmd == "재기":
    r = {}
    for p in a:
        im = Image.open(p).convert("RGB"); W, H = im.size; L = np.asarray(im.convert("LAB"))[..., 0] / 2.55; r[Path(p).stem] = []
        for f in json.loads(Path(p).with_suffix(".json").read_text("utf-8")):
            v = [np.median(c) for x, y in f["pts"] if (c := L[max(0, int(y * H) - 6):max(0, int(y * H) + 7), max(0, int(x * W) - 6):max(0, int(x * W) + 7)]).size]
            # 잘림을 보는 네모는 보이는 머리보다 1.18배 크다(2026-12-31에 잼). 크기를 잴 때는 보이는 만큼으로 줄인다
            q = [[g(b[i] for b in f["box"]) for i in (0, 1)] for g in (min, max)]; c = [sum(b[i] for b in q) / 2 for i in (0, 1)]; q = [round(c[i] + (b[i] - c[i]) / 1.18, 3) for b in q for i in (0, 1)]
            r[Path(p).stem].append({"이름": f["name"], "밝기": round(float(np.median(v)), 1) if v else None, "폭": round((q[2] - q[0]) * 100, 1), "위": round(q[1] * 100, 1), "칸": q, "잘림": any(not (0 <= x <= 1 and 0 <= y <= 1) for x, y in f["box"])})
    print(json.dumps(r, ensure_ascii=False))
elif cmd == "규격":
    from PIL import ImageFilter
    r = {}
    for p in a:
        im = Image.open(p).convert("RGB").resize((720, 800)); L = np.asarray(im.convert("LAB"), float)[..., 0] / 2.55
        y, x = np.gradient(np.asarray(im.convert("L").filter(ImageFilter.GaussianBlur(1.5)), float) / 2.55); low = np.hypot(x, y).reshape(20, 40, 18, 40).mean((1, 3))[10:] < .45; best = 0
        while low.any():
            st = [tuple(np.argwhere(low)[0])]; low[st[0]] = False; n = 0
            while st:
                i, j = st.pop(); n += 1
                for u, v in ((i + 1, j), (i - 1, j), (i, j + 1), (i, j - 1)):
                    if 0 <= u < 10 and 0 <= v < 18 and low[u, v]: low[u, v] = False; st.append((u, v))
            best = max(best, n)
        r[Path(p).stem] = {"빈 땅": round(best / 3.6, 1), "명암": round(float(np.percentile(L, 95) - np.percentile(L, 5)), 1)}
    print(json.dumps(r, ensure_ascii=False))
elif cmd == "차이": print(round(float(np.abs(small(a[0]) - small(a[1])).mean()), 2))
elif cmd == "앞모습":  # 네 모습이 한 줄인 그림에서는 앞모습만, 아니면 그대로 모은다. 그림자=1이면 검은 그림자로 바꾼다
    ims = []
    for p in a[2:]:
        im = Image.open(p).convert("RGB"); im = im.crop((0, 0, im.width // 4, im.height)) if im.width > im.height * 2 else im
        if a[1] == "1": v = np.asarray(im).astype(int); im = Image.fromarray(np.where((v.max(2) - v.min(2) < 18) & (v.min(2) > 150), 255, 25).astype("uint8")).convert("RGB")
        ims.append(im)
    sheet(ims, a[0], min(5, len(ims)))
elif cmd == "모음": sheet([Image.open(p) for p in a[2:]], a[0], int(a[1]))
else:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
    if cmd == "장면모음":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "scale=360:400", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 400, 360, 3); sheet([Image.fromarray(F[int(i)]) for i in np.linspace(0, len(F) - 1, int(a[2]))], a[1], 6, 300)
    elif cmd == "크게":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "scale=720:800", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 800, 720, 3); sheet([Image.fromarray(F[int(i)]) for i in np.linspace(0, len(F) - 1, 6)], a[1], 3, 600)
    elif cmd == "작게":
        im = Image.open(a[0]); w = im.width // 4; im.crop((0, 0, w, min(im.height, round(w * 10 / 9)))).resize((90, 100)).resize((360, 400)).save(a[1], quality=90)
    elif cmd == "변화":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "fps=8,scale=180:200", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 200, 180, 3).astype(np.int16); print(" ".join(f"{v:.1f}" for v in np.abs(np.diff(F, axis=0)).mean((1, 2, 3))))
    elif cmd == "번쩍임":  # 화면의 4분의 1 넘게 10% 이상 밝아졌다 어두워진 횟수. 1초 안에서 가장 많은 값
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "fps=24,scale=18:20:flags=area", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 360).astype(int); ref = F[0].copy(); way = np.zeros(360, int); turn = np.zeros(F.shape, int)
        for i, f in enumerate(F):
            up, dn = f - ref >= 25, ref - f >= 25; hit = (up & (way <= 0)) | (dn & (way >= 0)); turn[i] = hit
            way = np.where(up, 1, np.where(dn, -1, way)); go = up | dn | ((way > 0) & (f > ref)) | ((way < 0) & (f < ref)); ref = np.where(go, f, ref)
        print(max(int(np.quantile(turn[i:i + 24].sum(0), .75)) // 2 for i in range(len(F))))
    elif cmd == "멈춤":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "fps=24,scale=180:200", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 200, 180, 3).astype(np.int16)[:-round(float(a[1]) * 24)]; run = best = at = 0
        for i, v in enumerate(np.abs(np.diff(F, axis=0)).mean((1, 2, 3))):
            run = run + 1 if v < .12 else 0
            if run > best: best, at = run, i + 1 - run
        print(f"{best / 24:.2f} {at / 24:.2f}")
    elif cmd == "검은때":  # 가장 밝은 5%도 60이 안 되는 장을 센다. 앱에 있는 영상 파일 30개는 가장 어두운 순간에도 120쯤이다(2026-12-31)
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "fps=24,scale=90:100", "-f", "rawvideo", "-pix_fmt", "gray", "-"], capture_output=True, check=True).stdout
        d = np.flatnonzero(np.percentile(np.frombuffer(b, np.uint8).reshape(-1, 9000), 95, axis=1) < 60); print(f"{len(d) / 24:.2f} {d[0] / 24 if len(d) else 0:.2f}")
    elif cmd == "잇기":
        x = [q for p in a[1:] for q in ("-i", p)]; n = len(a) - 1
        subprocess.run([FF, "-loglevel", "error", *x, "-filter_complex", "".join(f"[{i}:v]" for i in range(n)) + f"concat=n={n}:v=1[v]", "-map", "[v]", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", a[0]], check=True)
    else: sys.exit("모르는 일: " + cmd)
