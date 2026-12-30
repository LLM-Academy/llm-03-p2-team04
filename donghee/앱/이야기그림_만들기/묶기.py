"""그린 컷을 앞부분 영상, 반복 영상, 첫 그림, 끝 그림으로 묶는다.
   python 묶기.py 황령산      (설정은 아래 이야기 표에 더한다)"""
import subprocess, sys, tempfile, shutil
from pathlib import Path
from PIL import Image, ImageChops, ImageStat
import numpy as np
import imageio_ffmpeg
HERE = Path(__file__).parent
# 장: (앞부분에 이어 붙일 컷, 마지막 컷, 마지막 컷에서 앞부분에 넣을 장 수). 반복은 3초(72장)
STORY = {"황령산": {1: (["f1", "f2"], "f3", 0), 2: (["c1", "c2"], "c3", 58), 3: (["d1", "d2"], "d3", 0), 4: (["e1", "e2"], "e3", 24)},
         "구봉산": {1: (["g1"], "g3", 0), 2: (["h1"], "h3", 0), 3: (["i1", "k1", "i2"], "i3", 0), 4: (["j1", "j2"], "j3", 0)},
         "장산": {1: (["l4", "l5"], "l6", 54), 2: (["m1"], "m4", 108), 3: (["o4"], "o6", 108), 4: (["o5"], "o3", 72)}}
# 컷이 바뀌는 곳을 겹쳐 넘길 장 수(12장이 0.5초). 겹친 만큼 영상이 짧아진다
MELT = {"구봉산": 12, "장산": 12, ("장산", 1): 19}
# 고개를 돌리듯 화면을 옆으로 휙 돌려 넘기는 곳. (이야기, 장, 몇 번째 이음)
PAN = set()
name = sys.argv[1] if len(sys.argv) > 1 else "황령산"
pages = [int(x) for x in sys.argv[2:]] or list(STORY[name])
out = HERE.parent / "그림" / f"{name}이야기"; out.mkdir(parents=True, exist_ok=True)
cut = lambda c: sorted((HERE / "결과" / "f" / c).glob("*.jpg"))
diff = lambda a, b: round(sum(ImageStat.Stat(ImageChops.difference(Image.open(a), Image.open(b))).mean) / 3, 2)
COLOR = ["-vf", "scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
def over(a, b, k, pan):
    a, b = (Image.open(x).convert("RGB") for x in (a, b))
    if not pan: return Image.blend(a, b, k)
    # 두 그림을 거울처럼 이어 붙인 긴 띠를 훑는다. 빠를수록 옆으로 흐려진다
    w, h = a.size; m = lambda im: im.transpose(Image.FLIP_LEFT_RIGHT); strip = np.concatenate([np.asarray(x, np.float32) for x in (a, m(a), m(b), b)], 1)
    ease = lambda x: (lambda x: x * x * x * (x * (6 * x - 15) + 10))(min(1, max(0, x))); s = .5 / 13; xs = [3 * w * ease(k - s + 2 * s * i / 47) for i in range(48)]
    return Image.fromarray((sum(strip[:, int(x):int(x) + w] for x in xs) / 48).round().astype("uint8"))
for n in pages:
    front, last, k = STORY[name][n]; end = cut(last); head = []; loop = end[k:]; melt = MELT.get((name, n), MELT.get(name, 0))
    for j, fs in enumerate([cut(c) for c in front] + ([end[:k]] if k else [])):
        m = melt if head else 0
        mixed = [over(a, b, (i + 1) / (m + 1), (name, n, j) in PAN) for i, (a, b) in enumerate(zip(head[-m:], fs[:m]))] if m else []
        head = (head[:-m] if m else head) + mixed + fs[m:]
    if len(loop) != 72: sys.exit(f"{n}장: 반복 부분이 72장이어야 하는데 {len(loop)}장이에요. {last} 컷을 다시 그려 주세요.")
    for kind, files in (("영상", head), ("반복", loop)):
        with tempfile.TemporaryDirectory() as d:
            for i, f in enumerate(files): f.save(f"{d}/{i:04d}.jpg", quality=95, subsampling=0) if isinstance(f, Image.Image) else shutil.copy(f, f"{d}/{i:04d}.jpg")
            subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-framerate", "24", "-i", f"{d}/%04d.jpg", *COLOR, "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-movflags", "+faststart", "-an", "-y", "-loglevel", "error", str(out / f"s{n}-{kind}.mp4")], check=True)
    Image.open(head[0]).save(out / f"s{n}-처음.webp", quality=86); Image.open(loop[40]).save(out / f"s{n}-끝.webp", quality=86)
    print(f"{n}장: 앞 {len(head)}장, 이음매 {diff(loop[-1], loop[0])} (옆 장 차이 {diff(loop[10], loop[11])}와 비슷하거나 작으면 자연스럽다)")
