"""일광산 네 장을 앱에서 쓰는 파일로 묶는다: s1~s4의 영상, 반복, 처음, 끝 (720×800, 초당 24장, 장산과 같은 형식)
   python 일광산-묶기_261231_V0.1.py <작업 폴더> [장 번호 ...]
   1장, 2장: <작업 폴더>/결과/f/{l1,l3,m1,m2}/0000.jpg ... (그리기 도구에 mv=1을 주어 그린 칸)
   3장: 이미 만든 일광산-3장미리보기 영상을 앞부분과 되풀이로 나눈다
   4장: <작업 폴더>/결과/f/o3 (골짜기 끝의 턱을 고쳐 다시 그린 칸 240장)"""
import subprocess, sys, tempfile
from pathlib import Path
import numpy as np
from PIL import Image
import imageio_ffmpeg
HERE, J, FF = Path(__file__).parent, Path(sys.argv[1]), imageio_ffmpeg.get_ffmpeg_exe()
PAGES = [int(x) for x in sys.argv[2:]] or [1, 2, 3, 4]
OUT = HERE / "그림" / "일광산이야기"; OUT.mkdir(parents=True, exist_ok=True)
W, H, FPS = 720, 800, 24
ss = lambda a, b, x: (lambda u: u * u * (3 - 2 * u))(min(max((x - a) / (b - a), 0.0), 1.0))
rd = lambda p: np.asarray(Image.open(p).convert("RGB"), np.float32)
# 장: (첫 장면, 둘째 장면, 둘째 장면이 시작하는 칸, 겹치기 시작, 겹치기 끝). 겹치는 동안 옅은 김을 얹는다
JOIN = {1: ("l1", "l3", 120, 5.0, 5.25, .3), 2: ("m1", "m2", 62, 2.7, 3.3, .5)}
FRONT = {1: 168, 2: 168, 3: 120, 4: 168}
rng = np.random.default_rng(7)
def noise(s):
    a = Image.fromarray((rng.random((H // s + 3, 2 * W // s + 3)) * 255).astype(np.uint8)).resize((2 * W + 2 * s, H + 2 * s), Image.BICUBIC)
    return np.asarray(a, np.float32)[s:s + H, s:s + 2 * W] / 255
N = np.clip((.7 * noise(260) + .3 * noise(130) - .1) / .8, 0, 1); BAND = np.exp(-(((np.arange(H)[:, None] - 430) / 260.0) ** 2)); MIST = np.array([150, 172, 210], np.float32)
def frames(n):
    if n == 4:
        for i in range(240): yield rd(J / f"결과/f/o3/{i:04d}.jpg").astype(np.uint8)
        return
    if n == 3:
        r = subprocess.run([FF, "-loglevel", "error", "-i", str(HERE / f"일광산-{n}장미리보기_261230_V0.1.mp4"), "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True)
        yield from np.frombuffer(r.stdout, np.uint8).reshape(-1, H, W, 3); return
    a, b, i0, t0, t1, m = JOIN[n]
    for i in range(240):
        t = i / FPS; k = ss(t0, t1, t); A = rd(J / f"결과/f/{a}/{i:04d}.jpg") if k < 1 else 0; B = rd(J / f"결과/f/{b}/{i - i0:04d}.jpg") if k > 0 else 0
        f = A * (1 - k) + B * k; al = m * ss(t0 - .35, (t0 + t1) / 2, t) * (1 - ss((t0 + t1) / 2, t1 + .45, t))
        if al > 0: x = int(40 * t); q = (al * N[:, x:x + W] * BAND)[..., None]; f = f * (1 - q) + MIST * q
        yield np.clip(f + .5, 0, 255).astype(np.uint8)
COLOR = ["-vf", "scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709"]
diff = lambda a, b: round(float(np.abs(a.astype(np.float32) - b).mean()), 2)
for n in PAGES:
    F = list(frames(n)); c = FRONT[n]; assert len(F) - c == 72, (n, len(F))
    for kind, fs in (("영상", F[:c]), ("반복", F[c:])):
        subprocess.run([FF, "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", *COLOR, "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-movflags", "+faststart", "-an", "-y", "-loglevel", "error", str(OUT / f"s{n}-{kind}.mp4")], input=b"".join(f.tobytes() for f in fs), check=True)
    Image.fromarray(F[0]).save(OUT / f"s{n}-처음.webp", quality=86); Image.fromarray(F[c + 40]).save(OUT / f"s{n}-끝.webp", quality=86)
    step = [diff(F[i], F[i + 1]) for i in range(len(F) - 1)]
    print(f"{n}장: 앞 {c}장, 되풀이 이음매 {diff(F[-1], F[c])} (되풀이 옆 장 차이 {max(step[c:])}까지), 앞→되풀이 {step[c - 1]}, 가장 큰 옆 장 차이 {max(step)} ({step.index(max(step)) / FPS:.2f}초)")
