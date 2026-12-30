"""산들 원본 그림(앱에 든 635x720 webp)을 관절별 조각으로 나눠 sandeul-parts.webp / sandeul-parts.json을 만든다.
사용: python parts.py <산들 원본 webp>"""
import sys, os, json
from PIL import Image, ImageDraw, ImageFilter, ImageChops
here = os.path.dirname(os.path.abspath(__file__)); src = Image.open(sys.argv[1]).convert("RGBA"); K = 4
P = {
 "gull": [(368,0),(535,0),(535,72),(500,77),(455,87),(435,89),(415,81),(402,73),(393,57),(385,37),(368,34)],
 "head": [(80,60),(180,0),(366,0),(368,36),(385,38),(393,58),(402,74),(415,82),(435,90),(455,88),(500,78),(535,73),(535,40),(635,40),(635,262),(420,283),(345,283),(300,270),(275,270.5),(250,269),(238,264),(224,247),(222,240),(200,247),(172,251.5),(150,249),(132,240),(129,262),(106,262),(100,229),(80,215)],
 "torso": [(168,232),(226,232),(226,247),(236,264),(246,271),(254,283),(260,298),(265,315),(265,338),(300,361),(322,383),(324,397),(300,404.5),(245,421),(215,424.5),(192,416),(179,401),(164,421),(148,422),(128,413),(98,412),(101,390),(140,356),(141,335),(137,312),(138,291),(147,278),(163,269)],
 "upper": [(243,266),(275,271),(345,284),(376,306),(374,323),(380,334),(390,344),(404,357),(406,377),(395,395),(366,396),(353,373),(356,357),(349,352),(347,366),(338,374),(325,368),(264,336),(250,326),(240,312),(237,295),(238,277)],
 "fore": [(243,266),(275,271),(345,284),(376,306),(374,323),(380,334),(390,344),(404,357),(406,377),(395,395),(366,396),(353,373),(356,357),(349,352),(347,366),(338,374),(325,368),(264,336),(250,326),(240,312),(237,295),(238,277)],
 "ribU": [(376,328),(384,339),(394,346),(425,336),(470,306),(500,318),(565,330),(570,292),(480,262),(430,264),(395,308)],
 "ribL": [(314,377),(340,397),(372,408),(400,400),(418,373),(425,355),(460,340),(522,355),(524,404),(505,400),(480,375),(440,385),(405,430),(375,436),(345,427),(316,403),(323,394)],
 "thA": [(158,421),(182,408),(215,424),(245,421),(300,403),(300,432),(291,470),(270,500),(242,525),(232,547),(205,562),(180,562),(163,551),(185,527),(178,512),(160,502.5),(148,500.5),(137,493),(132,480),(136,456)],
 "shin": [(130,512),(146,505),(160,506),(172,513),(181,522),(182,529),(166,549),(155,580),(138,611),(126,633),(112,630),(92,608),(83,598),(97,580),(109,550),(119,527)],
 "shoe": [(12,640),(18,622),(38,615),(55,611),(68,598),(86,597),(98,611),(118,629),(127,624),(130,612),(146,615),(142,630),(129,642),(124,676),(119,687),(108,686),(90,680.5),(62,672.5),(42,666),(24,656)],
}
cut, W, x, y, rowh, meta, items = {}, 1000, 0, 0, 0, {}, []
for n, poly in P.items():
    m = Image.new("L", (src.width * K, src.height * K)); ImageDraw.Draw(m).polygon([(a * K, b * K) for a, b in poly], fill=255)
    m = m.resize(src.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(.5)); im = src.copy(); im.putalpha(ImageChops.multiply(src.getchannel("A"), m))
    if n == "shoe":   # 발밑 이끼 색을 지운다
        px = im.load()
        for j in range(655, 695):
            for i in range(10, 130):
                r, g, b, a = px[i, j]
                if a and g > r * 1.08 and g > b * 1.6: px[i, j] = (44, 43, 45, a)
    if n in ("upper", "fore"):   # 팔꿈치에서 나누고, 이어지는 끝은 둥글게 겹친다
        ex, ey, ux, uy = 308, 327, .889, .457; c = Image.new("L", (src.width * K, src.height * K)); q = ImageDraw.Draw(c); f = 1 if n == "fore" else -1; far = 400
        q.polygon([((ex + a * far * -uy + b * far * ux * f) * K, (ey + a * far * ux + b * far * uy * f) * K) for a, b in ((-1, 0), (1, 0), (1, 1), (-1, 1))], fill=255); q.ellipse(((ex - 36) * K, (ey - 36) * K, (ex + 36) * K, (ey + 36) * K), fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel("A"), c.resize(src.size, Image.LANCZOS)))
    if n == "thA":    # 허벅지 윗부분은 엉덩이를 중심으로 둥글게
        c = Image.new("L", (src.width * K, src.height * K)); q = ImageDraw.Draw(c); q.rectangle((0, 440 * K, src.width * K, src.height * K), fill=255); q.ellipse((174 * K, 366 * K, 298 * K, 490 * K), fill=255); q.polygon([(174 * K, 428 * K), (298 * K, 428 * K), (298 * K, 445 * K), (130 * K, 445 * K), (146 * K, 438 * K)], fill=255)
        im.putalpha(ImageChops.multiply(im.getchannel("A"), c.resize(src.size, Image.LANCZOS)))
    box = im.getbbox(); items.append((n, im.crop(box), box))
    if n in ("shin", "shoe", "thA", "upper", "fore"):   # 먼 쪽 다리: 조금 어둡게, 바지는 물결무늬 없이
        if n == "thA":
            px = im.load(); sm = im.filter(ImageFilter.GaussianBlur(9)).load()
            for j in range(box[1], box[3]):
                for i in range(box[0], box[2]):
                    r, g, b, a = px[i, j]
                    if a and r > 70: v = 1 - (j - 400) / 420; px[i, j] = (int(38 * v), int(60 * v), int(88 * v), a)
        al = im.getchannel("A"); dk = im.convert("RGB").point(lambda v: int(v * (.88 if n in ("upper", "fore") else .8))).convert("RGBA"); dk.putalpha(al); items.append(({"thA": "thF"}.get(n, n + "F"), dk.crop(box), box))
for n, im, box in sorted(items, key=lambda t: -t[1].height):
    if x + im.width + 4 > W: x, y, rowh = 0, y + rowh + 4, 0
    meta[n] = [x, y, im.width, im.height, box[0], box[1]]; cut[n] = im; x += im.width + 4; rowh = max(rowh, im.height)
at = Image.new("RGBA", (W, y + rowh))
for n, im in cut.items(): at.paste(im, meta[n][:2])
at.save(os.path.join(here, "sandeul-parts.webp"), quality=90, method=6); json.dump(meta, open(os.path.join(here, "sandeul-parts.json"), "w")); print(at.size, os.path.getsize(os.path.join(here, "sandeul-parts.webp")), meta)
