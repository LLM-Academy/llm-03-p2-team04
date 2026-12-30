"""이수의 꾀꼬리 그림이 화면을 채우는 컷. 그림은 오리거나 고치지 않고, 흰 배경에 장면의 빛만 비춘다.
   art(장, 초)가 720x800 그림 한 장을 돌려준다. 3초마다 처음으로 돌아온다(다가가기는 앞 2초에 끝난다)"""
from pathlib import Path
import numpy as np
from PIL import Image
SRC = Path(__file__).parents[3] / "leesu" / "산신" / "장산-노랑꾀꼬리_261228_V0.1.png"
W, H = 720, 800
h = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)]) / 255
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
# 장: (그림에서 보여 줄 자리, 배경 위, 배경 아래, 빛 가운데, 빛의 크기, 빛의 색)
CUT = {1: ((-50, 1176, -285, 1077), "#cfe6ee", "#f3f1e2", (360, 380), 330, "#fffdf4"),
       3: ((1126, 1774, 110, 830), "#e9cdd6", "#fbe3c4", (330, 380), 300, "#fff3e0"),
       4: ((1126, 1774, 110, 830), "#d9b36a", "#f0cf8c", (330, 360), 340, "#fffbe6")}
_p = {}
def page(n):
    if n not in _p:
        x0, x1, y0, y1 = CUT[n][0]; a = np.asarray(Image.open(SRC).convert("RGB"))
        r = min(x1, 1126 if n == 1 else 1774)  # 1장은 옆의 꾀꼬리가 보이지 않게 여기까지만 쓴다
        b = a[max(0, y0):min(a.shape[0], y1), max(0, x0):r]
        _p[n] = Image.fromarray(np.pad(b, ((max(0, -y0), max(0, y1 - a.shape[0])), (max(0, -x0), x1 - r), (0, 0)), mode="edge"))
    return _p[n]
def art(n, t):
    im = page(n); w, k = im.width, min(1, max(0, t / 2)); z = 1 + .05 * (1 - (1 - k) ** 3); s = w / W / z
    a = np.asarray(im.transform((W, H), Image.AFFINE, (s, 0, (w - W * s) / 2, 0, s, (im.height - H * s) / 2), Image.BICUBIC)).astype(np.float32) / 255 / .992
    _, top, bot, (cx, cy), r, c = CUT[n]; g = (Y / H)[..., None]; bg = h(top) * (1 - g) + h(bot) * g
    r *= 1 + .1 * np.sin(2 * np.pi * t / 3); q = np.exp(-((X - cx) ** 2 + (Y - cy) ** 2) / r ** 2)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * (bg * (1 - q) + h(c) * q) * 255).astype("uint8"))
if __name__ == "__main__":  # python 꾀꼬리컷.py 1 l3   다가가는 3초와 반복 3초를 결과/f/l3에 그린다
    import sys
    n, cut = int(sys.argv[1]), sys.argv[2]; d = Path(__file__).parent / "결과" / "f" / cut; d.mkdir(parents=True, exist_ok=True)
    for i in range(144): art(n, i / 24).save(d / f"{i:04d}.jpg", quality=95, subsampling=0)
