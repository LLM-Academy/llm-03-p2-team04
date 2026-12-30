"""python 그림.py 재기 그림.jpg ...       얼굴 밝기(L*)와 머리 잘림을 잰다. 옆에 같은 이름의 json이 있어야 한다
   python 그림.py 차이 a.jpg b.jpg        두 그림의 차이(반복 이음매와 같은 자)
   python 그림.py 모음 나올것.jpg 줄당수 그림 ...
   python 그림.py 장면모음 영상.mp4 나올것.jpg 장수
   python 그림.py 변화 영상.mp4            8분의 1초마다 화면이 얼마나 바뀌는지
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
            r[Path(p).stem].append({"이름": f["name"], "밝기": round(float(np.median(v)), 1) if v else None, "잘림": any(not (0 <= x <= 1 and 0 <= y <= 1) for x, y in f["box"])})
    print(json.dumps(r, ensure_ascii=False))
elif cmd == "차이": print(round(float(np.abs(small(a[0]) - small(a[1])).mean()), 2))
elif cmd == "모음": sheet([Image.open(p) for p in a[2:]], a[0], int(a[1]))
else:
    import imageio_ffmpeg; FF = imageio_ffmpeg.get_ffmpeg_exe()
    if cmd == "장면모음":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "scale=360:400", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 400, 360, 3); sheet([Image.fromarray(F[int(i)]) for i in np.linspace(0, len(F) - 1, int(a[2]))], a[1], 6, 300)
    elif cmd == "작게":
        im = Image.open(a[0]); w = im.width // 4; im.crop((0, 0, w, min(im.height, round(w * 10 / 9)))).resize((90, 100)).resize((360, 400)).save(a[1], quality=90)
    elif cmd == "변화":
        b = subprocess.run([FF, "-loglevel", "error", "-i", a[0], "-vf", "fps=8,scale=180:200", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
        F = np.frombuffer(b, np.uint8).reshape(-1, 200, 180, 3).astype(np.int16); print(" ".join(f"{v:.1f}" for v in np.abs(np.diff(F, axis=0)).mean((1, 2, 3))))
    elif cmd == "잇기":
        x = [q for p in a[1:] for q in ("-i", p)]; n = len(a) - 1
        subprocess.run([FF, "-loglevel", "error", *x, "-filter_complex", "".join(f"[{i}:v]" for i in range(n)) + f"concat=n={n}:v=1[v]", "-map", "[v]", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", a[0]], check=True)
    else: sys.exit("모르는 일: " + cmd)
