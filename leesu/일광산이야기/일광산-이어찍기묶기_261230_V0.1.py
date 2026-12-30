# 일광산 3장, 4장을 카메라로 이어 그린 칸(초당 24장)을 장마다 영상 하나로 묶는다. 영상 하나는 10초 내외(앞부분 + 되풀이 3초 한 번)
# 3장(8초): n2 장면(0~3.4초)과 n3 장면(2.6~8초)을 2.6~3.4초에 겹치고, 그 사이를 김(안개)으로 덮는다. 5~8초가 되풀이
# 4장(10초): o3 장면 하나(mv=1). 7~10초가 되풀이
# python 일광산-이어찍기묶기_261230_V0.1.py <작업 폴더>   (작업 폴더/out 에 n2-t*.jpg, n3-t*.jpg, o3-t*.jpg 가 있어야 한다)
import sys, os, shutil, subprocess
import numpy as np
from PIL import Image
import imageio_ffmpeg

J = sys.argv[1]
O = f"{J}/mv"
FPS, W, H = 24, 720, 800
fmt = lambda t: f"{t:.4f}".rstrip("0").rstrip(".")
img = lambda c, i: np.asarray(Image.open(f"{J}/out/{c}-t{fmt(i / FPS)}.jpg").convert("RGB"), np.float32)
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(min(max((x - a) / (b - a), 0.0), 1.0))

# 김: 부드러운 잡음을 크게 늘려 옆으로 흘린다. 산 몸통 높이에 가장 짙다
rng = np.random.default_rng(7)
def noise(w, h, s):
    a = Image.fromarray((rng.random((h // s + 2, w // s + 2)) * 255).astype(np.uint8)).resize((w + 2 * s, h + 2 * s), Image.BICUBIC)
    return np.asarray(a, np.float32)[s:s + h, s:s + w] / 255
N = .6 * noise(2 * W, H, 90) + .4 * noise(2 * W, H, 36)
N = np.clip((N - .25) / .6, 0, 1)
y = np.arange(H)[:, None]
BAND = np.exp(-(((y - 430) / 230.0) ** 2))
MIST = np.array([205, 216, 236], np.float32)

def mist(f, t, a):
    if a <= 0: return f
    x0 = int(40 * t) % W
    al = (a * N[:, x0:x0 + W] * BAND)[..., None]
    return f * (1 - al) + MIST * al

def ch3(i):
    t = i / FPS
    if i < 63: f = img("n2", i)
    elif i < 82:
        a = ss(2.625, 3.375, t); f = img("n2", i) * (1 - a) + img("n3", i) * a
    else: f = img("n3", i)
    return mist(f, t, .7 * ss(2.2, 2.9, t) * (1 - ss(3.3, 4.1, t)))

# (이름, 그림 함수, 칸 수)
for name, fr, n in [("3장", ch3, 192), ("4장", lambda i: img("o3", i), 240)]:
    seq = f"{O}/seq-{name}"
    shutil.rmtree(seq, ignore_errors=True); os.makedirs(seq)
    for i in range(n):
        Image.fromarray(np.clip(fr(i), 0, 255).astype(np.uint8)).save(f"{seq}/{i:04d}.jpg", quality=93)
    mp4 = f"{O}/일광산-{name}미리보기.mp4"
    r = subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-framerate", str(FPS), "-i", f"{seq}/%04d.jpg", "-c:v", "libx264", "-crf", "20",
                        "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-y", "-loglevel", "error", mp4])
    print(name, n, "장", f"{n / FPS:.1f}초", "ok" if r.returncode == 0 else "fail", mp4)
