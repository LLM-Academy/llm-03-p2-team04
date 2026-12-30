"""날개를 접고 앉은 꾀꼬리를 만든다. 몸은 꾀꼬리_몸.png, 날개는 꾀꼬리_가림.png에서 떼어 쓴다(둘 다 이수의 그림).
   python 꾀꼬리접기.py   →  꾀꼬리_접음.png, 꾀꼬리_접음결.png. 꾀꼬리떼기.py를 먼저 돌린다"""
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
HERE = Path(__file__).parent
load = lambda n: np.asarray(Image.open(HERE / f"꾀꼬리_{n}.png").convert("RGBA")).astype(float)
body, hide = load("몸"), load("가림"); H, W = body.shape[:2]; Y, X = np.mgrid[0:H, 0:W]
def poly(size, pts):
    m = Image.new("L", (size[1] * 4, size[0] * 4)); ImageDraw.Draw(m).polygon([(x * 4, y * 4) for x, y in pts], fill=255)
    return np.asarray(m.resize((size[1], size[0]), Image.LANCZOS)).astype(float) / 255
# 편 날개를 걷어 낸 몸
L = np.interp(Y[:, 0], [215, 285, 440, 510, 530], [400, 478, 440, 446, 440])[:, None]; R = np.interp(Y[:, 0], [250, 300, 330, 440, 520], [795, 762, 712, 704, 738])[:, None]
keep = np.clip((X - L) / 2 + .5, 0, 1) * np.clip((R - X) / 2 + .5, 0, 1); keep = np.where(Y > 535, 1, np.where(Y < 215, (X > 400) & (X < 800), keep)); body[..., 3] *= keep
yellow = (hide[..., 0] > 135) & (hide[..., 0] - hide[..., 2] > 85)
def wing(outline, cover, at, to, turn, size, wide=1.0):
    """가림 그림에서 날개를 떼어(at이 어깨) 몸의 to 자리에 돌려 붙인다"""
    m = poly(hide.shape, outline); c = poly(hide.shape, cover) > .5
    ok = nd.binary_opening((m > .5) & (c | ~yellow), iterations=2); lab, n = nd.label(ok); ok = lab == 1 + np.argmax(np.bincount(lab.ravel())[1:])
    ok = nd.binary_fill_holes(nd.binary_closing(ok, iterations=3)) & (m > .5)
    al = np.minimum(nd.gaussian_filter(nd.binary_erosion(ok, iterations=1).astype(float), .9), hide[..., 3] / 255)
    t = np.radians(turn); dx, dy = X - to[0], Y - to[1]; u = (dx * np.cos(t) + dy * np.sin(t)) / size / wide + at[0]; v = (-dx * np.sin(t) + dy * np.cos(t)) / size + at[1]
    get = lambda a: nd.map_coordinates(a, [v, u], order=1, cval=0)
    a = get(al); return np.dstack([get(hide[..., i] * al) / np.maximum(a, 1e-3) for i in range(3)] + [a * 255])
def over(b, f, shade=0):
    a = f[..., 3:] / 255
    if shade: s = nd.shift(nd.gaussian_filter(a[..., 0], 9), (7, 0), order=1); b = b.copy(); b[..., :3] *= 1 - shade * s[..., None]
    ba = b[..., 3:] / 255; o = a + ba * (1 - a); return np.dstack([(f[..., :3] * a + b[..., :3] * ba * (1 - a)) / np.maximum(o, 1e-3), o * 255])
R_OUT = [(232, 322), (245, 303), (300, 303), (350, 328), (405, 388), (450, 440), (474, 500), (475, 570), (466, 620), (442, 668), (408, 660), (392, 634), (365, 618), (325, 582), (288, 522), (256, 462), (246, 402), (258, 385), (238, 350)]
R_COV = [(232, 322), (245, 303), (300, 303), (350, 328), (405, 388), (450, 440), (474, 500), (475, 575), (456, 578), (436, 548), (400, 528), (340, 478), (292, 436), (258, 385), (238, 350)]
L_OUT = [(203, 322), (192, 301), (140, 312), (85, 350), (35, 420), (10, 480), (10, 545), (22, 580), (32, 620), (55, 640), (85, 632), (118, 652), (118, 600), (140, 540), (160, 470), (176, 410), (180, 365), (200, 345)]
L_COV = [(203, 322), (192, 301), (140, 312), (85, 350), (35, 420), (10, 480), (10, 548), (24, 545), (50, 515), (100, 480), (150, 425), (178, 385), (182, 362), (200, 345)]
out = over(body, wing(L_OUT, L_COV, (175, 325), (474, 318), -17, .80, .86), .28)
out = over(out, wing(R_OUT, R_COV, (270, 322), (706, 322), 20, .88), .30)
A, c = out[..., 3] / 255, out[..., :3]
i = nd.distance_transform_edt(A <= .95, return_distances=False, return_indices=True); c = np.where((A > .02)[..., None], c, c[i[0], i[1]])
# 볼록한 정도(결). 꾀꼬리떼기.py와 같은 방법
d = np.minimum(nd.distance_transform_edt(A > .5) / 85, 1); hh = nd.gaussian_filter(85 * np.sqrt(1 - (1 - d) ** 2), 7) + 5 * nd.gaussian_filter(c.mean(2) / 255, 1.5)
gy, gx = np.gradient(hh); v = np.dstack([-gx * .8, gy * .8, np.ones_like(gx)]); v /= np.linalg.norm(v, axis=2, keepdims=True)
Image.fromarray(((v * .5 + .5) * 255).round().astype("uint8")).save(HERE / "꾀꼬리_접음결.png")
Image.fromarray(np.dstack([c, A * 255]).clip(0, 255).round().astype("uint8"), "RGBA").save(HERE / "꾀꼬리_접음.png")
