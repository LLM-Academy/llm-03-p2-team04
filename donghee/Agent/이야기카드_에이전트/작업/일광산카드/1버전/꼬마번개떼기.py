"""python 꼬마번개떼기.py 원본.png 나올폴더 확인그림.jpg
이수의 꼬마 번개 원본에서 흰 바탕과 바닥 그림자만 지운다. 꼬리 끝과 발끝까지 온전히 남기고, 안쪽으로 갈수록 둥글게 솟는 높이를 잰다. 원본은 고치지 않는다"""
import sys
from collections import deque
from pathlib import Path
import numpy as np
from PIL import Image, ImageFilter
src, out, look = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
im = Image.open(src).convert("RGB"); A = np.asarray(im).astype(float); H, W = A.shape[:2]
mx, mn = A.max(2), A.min(2); low = np.arange(H)[:, None] > H * .88
like = (mx - mn < np.where(low, 24, 16)) & (mn > np.where(low, 120, 215))
def flood(ok, seeds):
    m = np.zeros(ok.shape, bool); q = deque(seeds)
    while q:
        y, x = q.popleft()
        if 0 <= y < H and 0 <= x < W and ok[y, x] and not m[y, x]: m[y, x] = True; q.extend(((y+1, x), (y-1, x), (y, x+1), (y, x-1)))
    return m
bg = flood(like, [(y, x) for x in range(W) for y in (0, H-1)] + [(y, x) for y in range(H) for x in (0, W-1)])
# 나뭇가지 사이에 갇힌 흰 바탕
hole = (mx - mn < 9) & (mn > 243) & ~bg
for y, x in np.argwhere(hole[::4, ::4]) * 4:
    if hole[y, x]:
        one = flood(hole, [(y, x)]); hole &= ~one
        if one.sum() > 40: bg |= one
bg |= (np.arange(H)[:, None] > 1222) & (A[..., 0] > A[..., 1] - 6) & (mx - mn < 70)  # 발끝에 붙은 바닥 그림자
m = Image.fromarray((~bg * 255).astype("uint8")).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.MinFilter(5)); keep = np.asarray(m) > 128
# 가장 큰 덩어리만
left = keep.copy(); best = None
for y, x in np.argwhere(keep[::8, ::8]) * 8:
    if left[y, x]:
        one = flood(left, [(y, x)]); left &= ~one
        if best is None or one.sum() > best.sum(): best = one
keep = best
# 가장자리의 흰 기운이 비치지 않게, 안쪽 색을 바깥으로 넓힌다
C = A.copy(); K = keep.copy()
for _ in range(24):
    s = np.zeros_like(C); n = np.zeros((H, W))
    for dy, dx in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, -1), (1, -1), (-1, 1)):
        k = np.roll(K, (dy, dx), (0, 1)); s += np.roll(C, (dy, dx), (0, 1)) * k[..., None]; n += k
    new = ~K & (n > 0); C[new] = s[new] / n[new][:, None]; K |= new
# 옆면으로 말리는 가장자리는 가는 결을 문질러, 비스듬히 볼 때 줄무늬로 늘어나지 않게 한다
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
E = edt(keep); soft = np.dstack([gf(C[..., i], 7) for i in range(3)]); k = (1 - np.clip((E - 6) / 12, 0, 1))[..., None] * (np.arange(H)[:, None, None] > 440); C = C*(1 - k) + soft*k
al = np.asarray(Image.fromarray((keep * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(1.2)))
Image.fromarray(np.dstack([C, al]).round().astype("uint8")).save(out / "일광산번개_몸.png")
# 높이: 가장자리에서 떨어진 거리
s = 4; D = E[2::s, 2::s]; D = D[:H//s, :W//s]; z = np.sqrt(np.clip(1 - (1 - np.clip(D / 200, 0, 1))**2, 0, 1))
yy, xx = np.mgrid[0:z.shape[0], 0:z.shape[1]] * float(s)
z = np.asarray(Image.fromarray((np.clip(z / 1.1, 0, 1) * 255).astype("uint8")).filter(ImageFilter.GaussianBlur(3))).astype(float)
z = z * np.clip((D - 7) / 24, 0, 1)**.6  # 가장자리에서는 앞뒤가 딱 만난다
Image.fromarray(z.astype("uint8")).save(out / "일광산번개_높이.png")
show = Image.new("RGB", (W, H), "#33456a"); c = Image.open(out / "일광산번개_몸.png"); show.paste(c, (0, 0), c); show.save(look, quality=90); print(W, H, keep.sum(), np.argwhere(keep).min(0), np.argwhere(keep).max(0))
