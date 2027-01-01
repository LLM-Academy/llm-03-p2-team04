"""python 표면입히기.py 원본.png 나올폴더 확인그림.jpg
산신 원본에서 가장 큰 그림 하나를 떼고, 윤곽에서 안쪽으로 갈수록 둥글게 솟는 깊이를 잰다. 원본은 고치지 않는다"""
import json, sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
src, out, look = sys.argv[1], Path(sys.argv[2]), sys.argv[3]; out.mkdir(parents=True, exist_ok=True)
A = np.asarray(Image.open(src).convert("RGB")).astype(float); H, W = A.shape[:2]
def flood(ok, seeds):
    m = np.zeros(ok.shape, bool); q = deque(seeds)
    while q:
        y, x = q.popleft()
        if 0 <= y < ok.shape[0] and 0 <= x < ok.shape[1] and ok[y, x] and not m[y, x]: m[y, x] = True; q.extend(((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)))
    return m
# 바탕: 가장자리에서 이어진, 밝고 색이 옅은 곳(흰 바탕과 바닥 그림자)
mx, mn = A.max(2), A.min(2); low = np.arange(H)[:, None] > H * .7
like = ((mx - mn) < np.where(low, 34, 14)) & (mn > np.where(low, 165, 228))
edge = [(y, x) for x in range(W) for y in (0, H - 1)] + [(y, x) for y in range(H) for x in (0, W - 1)]
bg = flood(like, edge)
# 나뭇가지나 다리 사이에 갇힌 흰 바탕도 뺀다. 눈의 흰 점처럼 작은 것은 남긴다
hole = (mx - mn < 9) & (mn > 243) & ~bg
for y, x in np.argwhere(hole[::4, ::4]) * 4:
    if hole[y, x]:
        one = flood(hole, [(y, x)]); hole &= ~one
        if one.sum() > W * H * .00012: bg |= one
# 바닥 그림자: 아래쪽에 얇게 깔린 띠
for x in range(W):
    ys = np.nonzero(~bg[:, x])[0]
    if len(ys) and ys[-1] > H * .8:
        gap = np.nonzero(np.diff(ys) > 1)[0]; top = ys[gap[-1] + 1] if len(gap) else ys[0]
        if ys[-1] - top < H * .05: bg[top:ys[-1] + 1, x] = True
m = Image.fromarray((~bg * 255).astype("uint8")).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.2)); a = np.asarray(m)
left, best = a > 100, None
for y, x in ((y, x) for y in range(0, H, 8) for x in range(0, W, 8)):
    if left[y, x]:
        one = flood(left, [(y, x)]); left &= ~one
        if best is None or one.sum() > best.sum(): best = one
keep = np.asarray(Image.fromarray((best * 255).astype("uint8")).filter(ImageFilter.MaxFilter(5))) > 0
im = Image.fromarray(np.dstack([A, a * keep]).round().astype("uint8")); l, u, r, d = Image.fromarray((best * 255).astype("uint8")).getbbox(); p = 20
im = im.crop((l - p, u - p, r + p, d + p)); k = 900 / max(im.size); im = im.resize((round(im.width * k / 10) * 10, round(im.height * k / 10) * 10), Image.LANCZOS); im.save(out / "몸.png"); w, h = im.size
im.crop((0, 0, 4, 4)).convert("RGB").save(out / "눈.png")  # 눈 단계가 없는 인형이라 빈 자리만 둔다
g = np.pad(np.asarray(im.getchannel("A").resize((w // 10, h // 10), Image.BOX)) > 128, 1); P = np.argwhere(~g); D = np.zeros(g.shape)
for y, x in np.argwhere(g): D[y, x] = np.sqrt(((P - [y, x]) ** 2).sum(1).min())
D = D[1:-1, 1:-1]; z = np.sqrt(1 - (1 - np.clip(D / max(6, D.max() * .8), 0, 1)) ** 2); z = np.asarray(Image.fromarray((z * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.6)))
box = im.getchannel("A").point(lambda v: 255 * (v > 128)).getbbox()
(out / "깊이.json").write_text(json.dumps({"w": w, "h": h, "box": box, "eye": [0, 0, 4, 4], "cols": w // 10, "rows": h // 10, "z": "".join("%02x" % v for v in z.ravel())}), "utf-8")
show = Image.new("RGB", (w, h), "#8aa0b8"); show.paste(im, (0, 0), im); show.save(look, quality=90); print(w, h, box)
