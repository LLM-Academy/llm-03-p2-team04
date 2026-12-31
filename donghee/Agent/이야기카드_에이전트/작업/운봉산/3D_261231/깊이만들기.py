"""떼어 낸 산신 조각의 둥근 깊이를 재서 3D로 부풀릴 수 있게 한다. ../모션_261231/조각 을 읽어 조각/ 에 쓴다"""
import numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
H=Path(__file__).resolve().parent;(H/"조각").mkdir(exist_ok=True)
for n,e in(("몸","body"),("왼팔","armL"),("오른팔","armR"),("뒷모습","back")):
    im=Image.open(H.parent/"모션_261231/조각"/f"{n}.png");im.save(H/"조각"/f"{e}.png");a=np.asarray(im)[...,3]>128;R=min(a.shape)*(.30 if "arm" not in e else .42)
    d=np.clip(nd.distance_transform_edt(np.pad(a,1))[1:-1,1:-1]/R,0,1);z=np.sqrt(1-(1-d)**2);z=nd.gaussian_filter(z,min(a.shape)*.012)
    Image.fromarray((z*255).astype("uint8")).save(H/"조각"/f"{e}_z.png")
