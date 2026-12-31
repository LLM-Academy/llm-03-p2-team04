# 기존 코스에서 갈림길로 나갔다가 다시 만나는 코스를 만들어 ../갈림길코스.json에 쓴다. 설명은 ../README.md의 "갈림길 코스"
# 쓰는 법: python 만들기.py 길.json 고도타일폴더 확인일    (길.json은 ../../동행코치/길자료_만들기/길.txt를 Overpass에 넣어 받는다)
# AI를 쓰지 않는다. 길은 OpenStreetMap, 높이는 현정 표와 같은 Terrain Tiles를 20m마다 읽고 10m 미만 오르내림을 뺀다.
import heapq, json, math, os, sys, urllib.request
from pathlib import Path
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
ROADS, TILES, DAY = sys.argv[1], Path(sys.argv[2]), sys.argv[3]
DATA = json.loads((HERE / "../../동행코치/길자료.json").read_text("utf8"))
# 황령산은 뺀다. 수영구 고시의 폐쇄 노선 10개는 이름을 읽지 못했고 부산진구 · 남구 고시도 못 읽어, 새 갈래가 닫힌 길인지 알 수 없다.
COURSES = {"너덜겅 탐방로": "장산", "운봉산 둘레길": "운봉산", "일광산 2번": "일광산", "엄광산 3번": "구봉산"}
LIMIT_S = {"운봉산 둘레길": 6400}  # 6.63km 뒤는 좌표가 끊겨 있어 쓰지 않는다
TRAIL, ON, OFF, STEP = {"path", "footway", "steps", "track"}, 15, 40, 20
MAX_KM, PER_COURSE, DETOUR = 10, 5, 3000  # 가설: 10km까지, 코스마다 5개까지, 갈래 하나는 3km까지

def dist(a, b): return math.hypot((a[1] - b[1]) * math.cos(math.radians(a[0])) * 111320, (a[0] - b[0]) * 111320)
cache = {}
def pixel(x, y, z=14):
    k = (x // 256, y // 256)
    if k not in cache:
        p = TILES / f"{z}_{k[0]}_{k[1]}.png"
        if not p.exists(): p.write_bytes(urllib.request.urlopen(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{k[0]}/{k[1]}.png", timeout=30).read())
        cache[k] = np.asarray(Image.open(p).convert("RGB")).astype(float)
    r, g, b = cache[k][y % 256, x % 256]
    return r * 256 + g + b / 256 - 32768
def height(p):
    n = 2 ** 14 * 256; x = (p[1] + 180) / 360 * n - .5; y = (1 - math.asinh(math.tan(math.radians(p[0]))) / math.pi) / 2 * n - .5
    a, b = int(x), int(y); u, v = x - a, y - b
    return (pixel(a, b) * (1 - u) + pixel(a + 1, b) * u) * (1 - v) + (pixel(a, b + 1) * (1 - u) + pixel(a + 1, b + 1) * u) * v
def along(line):
    s = [0]
    for a, b in zip(line, line[1:]): s.append(s[-1] + dist(a, b))
    return s
def at(line, s, m):
    i = max(1, min(len(line) - 1, next((i for i, v in enumerate(s) if v >= m), len(s) - 1))); d = s[i] - s[i - 1]; t = (m - s[i - 1]) / d if d else 0
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]
def part(line, s, a, b): return [at(line, s, a)] + [p for p, v in zip(line, s) if a < v < b] + [at(line, s, b)]
def climb(h, t=10):  # 10m 미만의 오르내림을 뺀 오르막
    lo = hi = h[0]; way = total = 0
    for x in h[1:]:
        if way >= 0: hi = max(hi, x)
        if way <= 0: lo = min(lo, x)
        if way == 0:
            if x - lo >= t: way, hi = 1, x
            elif hi - x >= t: way, lo = -1, x
        elif way == 1 and hi - x >= t: total += hi - lo; way, lo = -1, x
        elif way == -1 and x - lo >= t: way, hi = 1, x
    return total + (hi - lo if way == 1 else 0)
def sample(line):
    s = along(line); n = max(2, round(s[-1] / STEP) + 1); m = [s[-1] * i / (n - 1) for i in range(n)]
    return m, [height(at(line, s, x)) for x in m]

kinds = {}
for w in json.loads(Path(ROADS).read_text("utf8"))["elements"]:
    t = w.get("tags", {}); g = w.get("geometry") or []
    if t.get("access") in ("no", "private", "customers") or t.get("foot") in ("no", "private"): continue
    for a, b in zip(g, g[1:]): kinds[frozenset(((round(a["lat"], 6), round(a["lon"], 6)), (round(b["lat"], 6), round(b["lon"], 6))))] = (t["highway"], t.get("name"))

out, base_check = [], {}
for name, mountain in COURSES.items():
    d = DATA["코스"][name]; line = d["선"]; s = along(line); end = LIMIT_S.get(name, s[-1]); pts = [tuple(p) for p in d["점"]]
    m, h = sample(line); base_check[name] = round(climb(h))
    dense = [(x, at(line, s, x)) for x in np.arange(0, s[-1], 10)]
    near = [min((dist(p, q), x) for x, q in dense) for p in pts]
    nxt = {}
    for i in range(0, len(d["이음"]), 2):
        a, b = d["이음"][i], d["이음"][i + 1]; k = kinds.get(frozenset((pts[a], pts[b])))
        if a != b and k and k[0] in TRAIL: w = dist(pts[a], pts[b]); nxt.setdefault(a, []).append((b, w)); nxt.setdefault(b, []).append((a, w))
    found = []
    for a in nxt:
        if near[a][0] > ON or near[a][1] > end: continue
        cost, prev, heap, done = {a: 0}, {}, [(0, a)], set()
        while heap:
            c, n = heapq.heappop(heap)
            if n in done or c > DETOUR: continue
            done.add(n)
            if n != a and near[n][0] <= ON:  # 코스에 다시 닿으면 그 너머는 찾지 않는다
                path = [n]
                while path[-1] != a: path.append(prev[path[-1]])
                path.reverse(); sa, sb = near[a][1], near[n][1]
                # 한 방향만 담는다(a가 출발점에 가까운 쪽). 코스 바로 옆을 따라가는 길은 갈래로 보지 않는다
                if sb - sa >= 300 and sb <= end and max(near[p][0] for p in path) >= OFF: found.append((sa, sb, c, path))
                continue
            for b, w in nxt[n]:
                if c + w < cost.get(b, 1e9): cost[b] = c + w; prev[b] = n; heapq.heappush(heap, (c + w, b))
    made = []
    for sa, sb, c, path in found:
        total = 2 * sa + (sb - sa) + c
        if not 2000 <= total <= MAX_KM * 1000: continue
        off = sum(dist(pts[p], pts[q]) for p, q in zip(path, path[1:]) if near[p][0] > ON or near[q][0] > ON)
        if off < 250: continue
        go, branch = part(line, s, 0, sa) if sa > 1 else [line[0]], [list(pts[p]) for p in path]
        for way in ("코스 먼저", "갈래 먼저"):
            loop = part(line, s, sa, sb) + branch[::-1] if way == "코스 먼저" else branch + part(line, s, sa, sb)[::-1]
            legs = ([("함께", go)] if sa > 150 else []) + [("돌기", loop if sa > 150 else go + loop + go[::-1])] + ([("돌아옴", go[::-1])] if sa > 150 else [])
            segs, km, whole, steep15, worst = [], 0, [], 0, 0
            for what, l in legs:
                L = along(l); n = max(1, round(L[-1] / 900))
                for i in range(n):
                    piece = part(l, L, L[-1] * i / n, L[-1] * (i + 1) / n); mm, hh = sample(piece); size = mm[-1] / 1000; k5 = max(1, round(100 / (mm[1] or 1)))
                    grades = [abs(hh[j] - hh[j - k5]) / (mm[j] - mm[j - k5]) * 100 for j in range(k5, len(hh))] or [abs(hh[-1] - hh[0]) / mm[-1] * 100]
                    steep15 += sum(g > 15 for g in grades) / len(grades) * size; h0, h1 = round(hh[0]), round(hh[-1])
                    a0 = round(km, 2); km += size; b0 = round(km, 2)
                    if segs: h0 = segs[-1]["h1"]
                    # 오르막은 높이 차이보다 작을 수 없다(10m 미만을 빼서 작아진 때)
                    segs.append({"no": len(segs) + 1, "end": b0, "km": round(b0 - a0, 2), "h0": h0, "h1": h1, "rise": h1 - h0, "up": max(round(climb(hh)), h1 - h0, 0), "slope": round(sum(abs(y - x) for x, y in zip(hh, hh[1:])) / mm[-1] * 100), "max": round(max(grades)), "guide": None})
                whole += l if not whole else l[1:]
            _, hh = sample(whole); up = max(round(climb(hh)), 1); km = segs[-1]["end"]
            made.append({"km": km, "up": up, "e": km + up / 100, "over": round(steep15 / km * 100), "worst": max(x["max"] for x in segs), "segs": segs, "line": whole, "path": set(path), "sa": sa, "sb": sb, "way": way, "off": off, "s15": steep15})
    # 덜 가파른 것부터 보고, 갈래가 절반 넘게 겹치거나 힘든 정도가 비슷하면 하나만 남긴다
    made = [x for x in made if x["over"] <= 40 and x["worst"] <= 45]
    made.sort(key=lambda x: (x["over"] > 20, -x["off"] / x["km"]))
    keep = []
    for x in made:
        if len(keep) < PER_COURSE and all(len(x["path"] & y["path"]) / min(len(x["path"]), len(y["path"])) < .5 and abs(x["e"] - y["e"]) > .7 for y in keep): keep.append(x)
    keep.sort(key=lambda x: x["e"])
    for i, x in enumerate(keep):
        out.append({"id": f"{name} 갈래 {'ABCDE'[i]}", "부모": name, "산": mountain, "거리_km": x["km"], "오르막_m": x["up"], "경사15초과_퍼센트": x["over"], "가장급한100m_퍼센트": x["worst"], "나가는곳_km": round(x["sa"] / 1000, 2), "만나는곳_km": round(x["sb"] / 1000, 2), "새길_km": round(x["off"] / 1000, 2), "방향": x["way"], "구간": x["segs"], "선": [[round(p[0], 6), round(p[1], 6)] for p in x["line"]]})
    print(name, "갈래 후보", len(found), "→", [(o["id"][-1], o["거리_km"], o["오르막_m"], f"15%초과 {o['경사15초과_퍼센트']}%", f"최대 {o['가장급한100m_퍼센트']}%", o["새길_km"]) for o in out if o["부모"] == name])
print("기존 코스로 확인한 오르막:", base_check)
(HERE / "../갈림길코스.json").write_text(json.dumps({"상태": "추정값 · 답사 전 · 팀 검수 전", "출처": "길: © OpenStreetMap contributors (ODbL) https://www.openstreetmap.org/copyright | 높이: https://registry.opendata.aws/terrain-tiles/", "확인일": DAY, "검산": base_check, "코스": out}, ensure_ascii=False, separators=(",", ":")), "utf8")
