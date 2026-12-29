"""이수의 꾀꼬리 그림에서 흰 배경을 걷어 내고 꾀꼬리와 바위를 따로 떼어 낸다. 원본은 고치지 않는다.
   python 꾀꼬리떼기.py   →  꾀꼬리_몸.png, 꾀꼬리_바위.png (장면에 넣는 재료)"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
HERE = Path(__file__).parent
a = np.asarray(Image.open(HERE.parents[2] / "leesu" / "산신" / "장산-노랑꾀꼬리_261228_V0.1.png").convert("RGB"))[:, :1126].astype(float)
H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]
# 가장자리에서 이어진 밝은 무채색만 배경이다(눈의 흰자는 남는다). 바닥 그림자도 함께 걷는다
sat = a.max(2) - a.min(2); pale = (a.min(2) > 200) & (sat < 16)
pale |= (Y > 765) & (a.min(2) > 150) & (sat < 40) & ((X < 288) | (X > 802) | (Y > 834))
pale &= ~((X > 494) & (X < 532) & (Y > 84) & (Y < 130) & (a.min(2) < 249))  # 왼쪽 눈의 흰자
lab, _ = nd.label(pale); box = nd.find_objects(lab); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]])
big = [i for i, n in enumerate(np.bincount(lab.ravel())) if i and n > 60 and i not in edge and box[i - 1][0].start >= 215]
bg = np.isin(lab, [i for i in edge if i] + big)
solid = nd.binary_opening(~bg, iterations=1); l2, m = nd.label(solid); n = np.bincount(l2.ravel()); solid = np.isin(l2, [i for i in range(1, m + 1) if n[i] > 400])
# 가장자리 색에서 흰색을 빼고 투명도를 구한다
core = nd.binary_erosion(solid, iterations=3); idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); f = a[idx[0], idx[1]]
near = nd.binary_dilation(solid, iterations=1) & ~core; w = 254 - f
al = np.where(core, 1., np.where(near, np.clip(((254 - a) * w).sum(2) / np.maximum((w * w).sum(2), 1), 0, 1), 0.))
rgb = np.where(core[..., None], a, f)
# 발(주황)은 꾀꼬리, 나머지 아래쪽은 바위
feet = (a[..., 0] - a[..., 2] > 75) & (a[..., 0] > a[..., 1] * 1.38) & (Y > 580) & (Y < 705) & (X > 432) & (X < 695)
feet = nd.binary_closing(nd.binary_opening(feet, iterations=1), iterations=4); feet = nd.binary_dilation(feet, iterations=1)
low = ((Y > 545) & (X < 455)) | ((Y > 632) & (X < 690)) | ((Y > 672) & (X < 730)) | (Y > 706)
rock = low & ~feet
def save(name, m, fill=False):
    A = al * m; c = rgb.copy()
    if fill:  # 발에 가렸던 이끼는 옆의 이끼로 메운다
        top = np.interp(X[0], [455, 500, 560, 620, 690, 735], [668, 646, 637, 644, 668, 704]); foot = nd.binary_dilation(feet, iterations=4)
        hole = (Y > top) & (Y < 706) & (X > 455) & (X < 735) & (foot | (A < .95)); A[hole] = 1; c[hole] = np.roll(a, -78, 0)[hole]
    k = A > .95; i = nd.distance_transform_edt(~k, return_distances=False, return_indices=True); c = np.where((A > 0)[..., None], c, c[i[0], i[1]])
    # 햇빛을 받을 수 있게 볼록한 정도를 그림(결)으로 만든다
    d = np.minimum(nd.distance_transform_edt(A > .5) / 85, 1); hh = nd.gaussian_filter(85 * np.sqrt(1 - (1 - d) ** 2), 7) + 5 * nd.gaussian_filter(c.mean(2) / 255, 1.5)
    gy, gx = np.gradient(hh); v = np.dstack([-gx * .8, gy * .8, np.ones_like(gx)]); v /= np.linalg.norm(v, axis=2, keepdims=True)
    Image.fromarray(((v * .5 + .5) * 255).round().astype("uint8")).save(HERE / name.replace(".png", "결.png"))
    Image.fromarray(np.dstack([c, A * 255]).round().astype("uint8"), "RGBA").save(HERE / name)
save("꾀꼬리_몸.png", ~rock); save("꾀꼬리_바위.png", rock, True)

# 눈을 가린 꾀꼬리(3장). 바닥 그림자까지 걷는다
a = np.asarray(Image.open(HERE.parents[2] / "leesu" / "산신" / "장산-노랑꾀꼬리_261228_V0.1.png").convert("RGB"))[:, 1126:].astype(float)
H, W = a.shape[:2]; Y, X = np.mgrid[0:H, 0:W]; sat = a.max(2) - a.min(2)
pale = ((a.min(2) > 200) & (sat < 16)) | ((Y > 735) & (a.min(2) > 105) & (sat < 62))
lab, _ = nd.label(pale); edge = np.unique(np.r_[lab[0], lab[-1], lab[:, 0], lab[:, -1]]); n = np.bincount(lab.ravel())
bg = np.isin(lab, [i for i in range(1, len(n)) if i in edge or (n[i] > 60 and (lab[600:] == i).any())])
solid = nd.binary_opening(~bg, iterations=1); l2, m = nd.label(solid); solid = l2 == 1 + np.argmax(np.bincount(l2.ravel())[1:])
core = nd.binary_erosion(solid, iterations=3); idx = nd.distance_transform_edt(~core, return_distances=False, return_indices=True); f = a[idx[0], idx[1]]
near = nd.binary_dilation(solid, iterations=1) & ~core; w = 254 - f
al = np.where(core, 1., np.where(near, np.clip(((254 - a) * w).sum(2) / np.maximum((w * w).sum(2), 1), 0, 1), 0.)); rgb = np.where(core[..., None], a, f); feet = np.zeros_like(solid)
save("꾀꼬리_가림.png", np.ones_like(al))
