"""산 들머리 음식점 수 증감 계산. 기준: 상권증감-기준_261229_V0.1.md

사용: python 상권증감-계산_261229_V0.1.py <인허가 CSV 또는 ZIP> [<CSV 또는 ZIP> ...]
필요: pandas, pyproj. 원본 CSV는 저장소에 두지 않는다. 출력은 집계표뿐이다.
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from pyproj import Transformer

HERE = Path(__file__).parent
DATES = ["2016-12-31", "2019-12-31", "2022-12-31", "2025-12-31", "2026-11-30"]
BASE, END = DATES[0], "2025-12-31"
# 좌표계 EPSG:5174 (보정 Bessel). 데이터 설명의 좌표계가 다르면 고친다.
TM5174 = ("+proj=tmerc +lat_0=38 +lon_0=127.0028902777778 +k=1 +x_0=200000 +y_0=500000 "
          "+ellps=bessel +units=m +towgs84=-115.8,474.99,674.11,1.16,-2.31,-1.63,6.43")
# 이후 모든 거리는 UTM-K(EPSG:5179, m)에서 잰다.
TO_M = Transformer.from_crs("EPSG:4326", "EPSG:5179", always_xy=True)
FROM_5174 = Transformer.from_crs(TM5174, "EPSG:5179", always_xy=True)

TRAILHEADS = {  # (경도, 위도)
    "장산": [(129.1364167, 35.2031736), (129.1676689, 35.1808729)],
    "운봉산": [(129.1337918, 35.2275918)],
    "황령산": [(129.107567, 35.167456), (129.082903, 35.154861)],
    "일광산": [(129.20792, 35.252662), (129.211217, 35.261461)],
    "구봉산": [(129.027292, 35.114205), (129.014498, 35.12079)],
    "금정산": [(129.0686722, 35.2840836)],  # 산성마을은 자료에서 더한다
}


def read(path):
    for enc in ("cp949", "utf-8-sig"):
        try:
            return pd.read_csv(path, encoding=enc, dtype=str, low_memory=False)
        except UnicodeDecodeError:
            continue
    raise SystemExit(f"글자 코드를 읽지 못함: {path}")


def column(df, *keys):
    for c in df.columns:
        if all(k in c for k in keys):
            return c
    raise SystemExit(f"열을 찾지 못함 {keys}. 실제 열: {list(df.columns)}")


def load(paths):
    frames = []
    for p in paths:
        d = read(p)
        addr = d[column(d, "지번", "주소")].fillna("") + " | " + d[column(d, "도로명", "주소")].fillna("")
        frames.append(pd.DataFrame({
            "addr": addr,
            "open": pd.to_datetime(d[column(d, "인허가일")], errors="coerce"),
            "close": pd.to_datetime(d[column(d, "폐업일")], errors="coerce"),
            "status": d[column(d, "영업상태명")].fillna(""),
            "x": pd.to_numeric(d[column(d, "좌표", "X")].str.strip(), errors="coerce"),
            "y": pd.to_numeric(d[column(d, "좌표", "Y")].str.strip(), errors="coerce"),
        }))
    d = pd.concat(frames, ignore_index=True)
    d = d[d.addr.str.contains("부산광역시")]
    total = len(d)
    bad_date = d.open.isna() | (d.close.isna() & d.status.str.contains("폐업|취소|말소"))
    no_xy = d.x.isna() | d.y.isna()
    print(f"부산 {total:,}건 · 날짜가 비어 뺀 것 {bad_date.sum():,} · 좌표 없어 뺀 것 {(no_xy & ~bad_date).sum():,}")
    d = d[~bad_date & ~no_xy].copy()
    d["mx"], d["my"] = FROM_5174.transform(d.x.to_numpy(), d.y.to_numpy())
    d["gu"] = d.addr.str.extract(r"부산광역시\s+(\S+?[구군])")[0]
    return d


def alive(d, day):
    t = pd.Timestamp(day)
    return ((d.open <= t) & (d.close.isna() | (d.close > t))).to_numpy()


def near(xy, points, r):
    mask = np.zeros(len(xy), bool)
    for p in points:
        mask |= ((xy - p) ** 2).sum(1) <= r * r
    return mask


def main(paths):
    d = load(paths)
    xy = d[["mx", "my"]].to_numpy()
    gu = d.gu.to_numpy()
    flags = {day: alive(d, day) for day in DATES}

    heads = {m: [np.array(TO_M.transform(*p)) for p in ps] for m, ps in TRAILHEADS.items()}
    village = d.addr.str.contains("금성동").to_numpy() & flags[END]
    if village.any():
        heads["금정산"].append(np.median(xy[village], axis=0))

    peaks = pd.read_csv(HERE.parent / "donghee/reseach/csv/2026-12-23-부산산목록.csv", encoding="utf-8-sig")
    lat = next(c for c in peaks.columns if "위도" in c)
    lon = next(c for c in peaks.columns if "경도" in c)
    avoid = [np.array(TO_M.transform(x, y)) for x, y in zip(peaks[lon], peaks[lat]) if x == x and y == y]
    avoid += [p for ps in heads.values() for p in ps]

    # 비교 후보: 200m 격자 가운데 점
    cells = np.unique(np.round(xy / 200).astype(int), axis=0) * 200.0
    far = np.ones(len(cells), bool)
    for p in avoid:
        far &= ((cells - p) ** 2).sum(1) >= 1000 ** 2
    cells = cells[far]

    rows = []
    for r in (300, 500):
        cache = []
        for c in cells:
            box = np.where((np.abs(xy[:, 0] - c[0]) <= r) & (np.abs(xy[:, 1] - c[1]) <= r))[0]
            idx = box[((xy[box] - c) ** 2).sum(1) <= r * r]
            if len(idx):
                cache.append((c, idx, int(flags[BASE][idx].sum()), pd.Series(gu[idx]).mode().iat[0]))
        for mountain, points in heads.items():
            here = near(xy, points, r)
            n = {day: int((here & flags[day]).sum()) for day in DATES}
            gus = set(pd.Series(gu[here]).dropna())
            target = n[BASE] / len(points)
            pool = sorted((x for x in cache if x[3] in gus and x[2] and abs(x[2] - target) <= 0.3 * target),
                          key=lambda x: abs(x[2] - target))
            picked = []
            for c, idx, base_n, _ in pool:
                if all(((c - q) ** 2).sum() >= (2 * r) ** 2 for q, *_ in picked):
                    picked.append((c, idx, base_n))
                if len(picked) == 5:
                    break
            change = 100 * (n[END] - n[BASE]) / n[BASE] if n[BASE] else np.nan
            comp = [100 * (int(flags[END][i].sum()) - b) / b for _, i, b in picked]
            comp_mid = float(np.median(comp)) if comp else np.nan
            opened = here & (d.open > pd.Timestamp(BASE)).to_numpy() & (d.open <= pd.Timestamp(END)).to_numpy()
            closed = here & (d.close > pd.Timestamp(BASE)).to_numpy() & (d.close <= pd.Timestamp(END)).to_numpy()
            rows.append({"산": mountain, "반경_m": r, **{f"점포_{k}": v for k, v in n.items()},
                         "개업_2017_2025": int(opened.sum()), "폐업_2017_2025": int(closed.sum()),
                         "증감률": round(change, 1), "비교지점수": len(comp), "비교증감률": round(comp_mid, 1),
                         "차이_p": round(change - comp_mid, 1)})

    out = pd.DataFrame(rows)
    verdict = {}
    for mountain, g in out.groupby("산"):
        small = g.loc[g["반경_m"] == 300, f"점포_{BASE}"].iat[0] < 30
        diff = g["차이_p"]
        if small or diff.isna().any():
            verdict[mountain] = "판정 보류(30곳 미만 또는 비교 지점 없음)"
        elif (diff <= -10).all():
            verdict[mountain] = "동네보다 더 줄었다"
        elif (diff >= 10).all():
            verdict[mountain] = "동네보다 낫다"
        else:
            verdict[mountain] = "뚜렷한 차이 없음 또는 불분명"
    out["판정"] = out["산"].map(verdict)
    out.to_csv(HERE / "상권증감-결과_261229_V0.1.csv", index=False, encoding="utf-8-sig")
    print(out.to_string(index=False))


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    main(sys.argv[1:])
