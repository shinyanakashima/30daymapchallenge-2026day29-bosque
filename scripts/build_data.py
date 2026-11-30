"""Build the web data in site/ from Hansen Global Forest Change, ESA WorldCover and geoBoundaries.

Usage: python3 scripts/build_data.py RAW_DIR [WORK_DIR]

RAW_DIR must contain:
  hansen/Hansen_GFC-2024-v1.12_{treecover2000,lossyear,datamask}_{10S_070W,10S_060W,20S_070W,20S_060W}.tif
  wc/ESA_WorldCover_10m_2021_v200_*_Map.tif   (tiles covering Paraguay)
  geoBoundaries-PRY-ADM0.geojson, geoBoundaries-PRY-ADM1.geojson, geoBoundaries-PRY-ADM2.geojson
  (+ the *_simplified.geojson versions of ADM0 and ADM1)
WORK_DIR (default RAW_DIR/work) receives the full-resolution change raster (GeoTIFF).

Pixel codes of the change raster and of the PNG tiles:
  1..24  year of forest loss (2000 + code) where the pixel became cropland or grassland
         (loss 2001-2020: checked against WorldCover 2021; loss 2021-2024: not checked)
  100    forest in 2000 without loss in 2001-2024
  101    not forest in 2000
  102    forest lost in 2001-2020 that is not cropland or grassland in WorldCover 2021
  103    water (Hansen data mask)
  0      outside Paraguay / no data
"""
import sys, json, math, glob, warnings
from pathlib import Path
import numpy as np
import rasterio
from rasterio.merge import merge
from rasterio.warp import reproject, Resampling
from rasterio.windows import from_bounds, Window
from rasterio.features import rasterize
from rasterio.transform import from_origin
import geopandas as gpd
from PIL import Image

warnings.filterwarnings('ignore')
RAW = Path(sys.argv[1])
WORK = Path(sys.argv[2]) if len(sys.argv) > 2 else RAW / 'work'
WORK.mkdir(parents=True, exist_ok=True)
SITE = Path(__file__).resolve().parent.parent / 'site'
DATA = SITE / 'data'
DATA.mkdir(parents=True, exist_ok=True)

FOREST_MIN_COVER = 30          # % tree canopy cover in 2000 to count as forest
CAMPO = (30, 40)               # WorldCover 2021: grassland, cropland
CHECK_LAST_YEAR = 20           # loss up to 2020 is checked against WorldCover 2021
CHACO = {'PRESIDENTE HAYES', 'BOQUERON', 'ALTO PARAGUAY'}

RES = 0.00025
W, S, E, N = -62.70, -27.65, -54.20, -19.25
WIDTH, HEIGHT = round((E - W) / RES), round((N - S) / RES)
TF = from_origin(W, N, RES, RES)
YGZ_BOX = (-55.45, -25.70, -54.75, -25.15)

# ------------------------------------------------------------------ inputs
HANSEN = {v: sorted(glob.glob(str(RAW / 'hansen' / f'Hansen_GFC-2024-v1.12_{v}_*.tif')))
          for v in ('treecover2000', 'lossyear', 'datamask')}
assert all(len(f) == 4 for f in HANSEN.values()), HANSEN
WC_FILES = []
for f in sorted(glob.glob(str(RAW / 'wc' / '*_Map.tif'))):
    with rasterio.open(f) as src:
        b = src.bounds
    if b.left < E and b.right > W and b.bottom < N and b.top > S:
        WC_FILES.append((f, b))

adm0 = gpd.read_file(RAW / 'geoBoundaries-PRY-ADM0.geojson').to_crs(4326)
adm1 = gpd.read_file(RAW / 'geoBoundaries-PRY-ADM1.geojson').to_crs(4326)
adm2 = gpd.read_file(RAW / 'geoBoundaries-PRY-ADM2.geojson').to_crs(4326)
ygz = adm2[adm2.shapeName == 'YGUAZU']
assert len(ygz) == 1
REGION_SHAPES = [(g, 2 if n in CHACO else 1) for g, n in zip(adm1.geometry, adm1.shapeName)]

R_EARTH = 6371007.2  # authalic radius (m)
lat_edges = N - np.arange(HEIGHT + 1) * RES
row_area_ha = (R_EARTH ** 2 * math.radians(RES) * np.abs(np.sin(np.radians(lat_edges[:-1])) -
               np.sin(np.radians(lat_edges[1:])))) / 1e4

ZKEYS = ['pais', 'oriental', 'chaco', 'yguazu']
acc_code = {k: np.zeros(256) for k in ZKEYS}      # area (ha) by pixel code
acc_other = {k: np.zeros(256) for k in ZKEYS}     # area (ha) of code 102 by loss year

def hansen(var, tf, h):
    l, t = tf.c, tf.f
    arr, atf = merge(HANSEN[var], bounds=(l, t - h * RES, l + WIDTH * RES, t), res=RES, nodata=0)
    assert arr.shape[1] >= h and arr.shape[2] >= WIDTH and abs(atf.c - l) < 1e-9 and abs(atf.f - t) < 1e-9, (arr.shape, atf)
    return arr[0, :h, :WIDTH]

def accumulate(acc, values, mask, rows):
    for r in range(values.shape[0]):
        m = mask[r]
        if m.any():
            acc += np.bincount(values[r][m], minlength=256) * rows[r]

STRIP = 1200
out_tif = WORK / 'pry_cambio.tif'
profile = dict(driver='GTiff', width=WIDTH, height=HEIGHT, count=1, dtype='uint8', crs='EPSG:4326', transform=TF,
               nodata=0, compress='deflate', tiled=True, blockxsize=512, blockysize=512)
with rasterio.open(out_tif, 'w', **profile) as dst:
    for r0 in range(0, HEIGHT, STRIP):
        h = min(STRIP, HEIGHT - r0)
        tf = rasterio.windows.transform(Window(0, r0, WIDTH, h), TF)
        top, bottom = N - r0 * RES, N - (r0 + h) * RES
        forest = hansen('treecover2000', tf, h) >= FOREST_MIN_COVER
        datamask = hansen('datamask', tf, h)
        lossyear = hansen('lossyear', tf, h)

        wc = np.zeros((h, WIDTH), np.uint8)
        for f, b in WC_FILES:
            if b.bottom >= top or b.top <= bottom:
                continue
            with rasterio.open(f) as src:
                l, rr = max(b.left, W), min(b.right, E)
                win = from_bounds(l, max(b.bottom, bottom), rr, min(b.top, top), tf).round_offsets().round_lengths()
                c0, rw0 = win.col_off, win.row_off
                hh, ww = min(win.height, h - rw0), min(win.width, WIDTH - c0)
                if hh <= 0 or ww <= 0:
                    continue
                sub = np.zeros((hh, ww), np.uint8)
                reproject(rasterio.band(src, 1), sub, dst_transform=rasterio.windows.transform(Window(c0, rw0, ww, hh), tf),
                          dst_crs='EPSG:4326', resampling=Resampling.mode, num_threads=4)
                np.copyto(wc[rw0:rw0 + hh, c0:c0 + ww], sub, where=sub > 0)

        inside = rasterize(((g, 1) for g in adm0.geometry), out_shape=(h, WIDTH), transform=tf, fill=0,
                           dtype='uint8').astype(bool)
        region = rasterize(REGION_SHAPES, out_shape=(h, WIDTH), transform=tf, fill=0, dtype='uint8')
        region[~inside] = 0
        region[inside & (region == 0)] = 1  # slivers between the ADM0 and ADM1 outlines
        yg = rasterize(((g, 1) for g in ygz.geometry), out_shape=(h, WIDTH), transform=tf, fill=0,
                       dtype='uint8').astype(bool)

        code = np.zeros((h, WIDTH), np.uint8)
        land = inside & (datamask == 1)
        code[inside & (datamask == 2)] = 103
        code[land & ~forest] = 101
        code[land & forest & (lossyear == 0)] = 100
        lost = land & forest & (lossyear > 0)
        to_campo = lost & ((lossyear > CHECK_LAST_YEAR) | np.isin(wc, CAMPO))
        code[to_campo] = lossyear[to_campo]
        code[lost & ~to_campo] = 102
        dst.write(code, 1, window=Window(0, r0, WIDTH, h))

        rows = row_area_ha[r0:r0 + h]
        other = code == 102
        for k, m in (('pais', region > 0), ('oriental', region == 1), ('chaco', region == 2), ('yguazu', yg)):
            accumulate(acc_code[k], code, m, rows)
            accumulate(acc_other[k], lossyear, m & other, rows)
        print(f'  rows {r0}-{r0 + h} / {HEIGHT}', flush=True)
print('  wrote', out_tif)

# ------------------------------------------------------------------ statistics
YEARS = list(range(2000, 2025))
stats = {'years': YEARS, 'forest_min_cover': FOREST_MIN_COVER, 'regions': {}}
for k in ZKEYS:
    a, o = acc_code[k], acc_other[k]
    campo_y = [float(a[y - 2000]) for y in YEARS[1:]]
    other_y = [float(o[y - 2000]) for y in YEARS[1:]]
    f2000 = float(a[1:25].sum() + a[100] + a[102])
    loss = np.cumsum(np.array(campo_y) + np.array(other_y))
    stats['regions'][k] = {
        'forest2000_ha': round(f2000), 'forest_ha': [round(f2000)] + [round(f2000 - v) for v in loss],
        'campo_ha': [round(v) for v in campo_y], 'other_ha': [round(v) for v in other_y],
        'forest_remaining_ha': round(float(a[100])), 'nonforest_ha': round(float(a[101])),
        'water_ha': round(float(a[103])), 'total_ha': round(float(a.sum()))}
(DATA / 'stats.json').write_text(json.dumps(stats, separators=(',', ':')))
for k, s in stats['regions'].items():
    print(f"  {k}: forest 2000 {s['forest2000_ha']/1e3:,.0f} kha -> 2024 {s['forest_ha'][-1]/1e3:,.0f} kha; "
          f"to campo {sum(s['campo_ha'])/1e3:,.0f} kha, other loss {sum(s['other_ha'])/1e3:,.0f} kha")

# ------------------------------------------------------------------ tiles (EPSG:3857 XYZ, grayscale PNG = code)
print('tiles')
TILE = 256
M = 20037508.342789244

def lon2x(lon, z): return (lon + 180) / 360 * 2 ** z
def lat2y(lat, z):
    s = math.sin(math.radians(lat))
    return (0.5 - math.log((1 + s) / (1 - s)) / (4 * math.pi)) * 2 ** z

def tile_range(box, z):
    w, s, e, n = box
    return (int(lon2x(w, z)), int(lon2x(e, z)), int(lat2y(n, z)), int(lat2y(s, z)))

def build(name, box, zooms):
    n_tiles = 0
    for z in zooms:
        x0, x1, y0, y1 = tile_range(box, z)
        nx, ny = x1 - x0 + 1, y1 - y0 + 1
        size = M * 2 / 2 ** z
        dst_tf = rasterio.transform.from_origin(-M + x0 * size, M - y0 * size, size / TILE, size / TILE)
        merc = np.zeros((ny * TILE, nx * TILE), np.uint8)
        reproject(rasterio.band(SRC, 1), merc, src_nodata=0, dst_transform=dst_tf,
                  dst_crs='EPSG:3857', dst_nodata=0, resampling=Resampling.mode if z <= 12 else Resampling.nearest,
                  num_threads=4)
        for ix in range(nx):
            for iy in range(ny):
                t = merc[iy * TILE:(iy + 1) * TILE, ix * TILE:(ix + 1) * TILE]
                p = SITE / 'tiles' / name / str(z) / str(x0 + ix)
                p.mkdir(parents=True, exist_ok=True)
                Image.fromarray(t, 'L').save(p / f'{y0 + iy}.png', optimize=True)
                n_tiles += 1
        print(f'  {name} z{z}: {nx}x{ny}')
    return n_tiles

import shutil
SRC = rasterio.open(out_tif)
shutil.rmtree(SITE / 'tiles', ignore_errors=True)
nt = build('pais', (W, S, E, N), range(4, 11)) + build('yguazu', YGZ_BOX, range(11, 14))
meta = {'pais': {'bounds': [W, S, E, N], 'minzoom': 4, 'maxzoom': 10},
        'yguazu': {'bounds': list(YGZ_BOX), 'minzoom': 11, 'maxzoom': 13}}
(DATA / 'tiles.json').write_text(json.dumps(meta))
print('  tiles:', nt)

# ------------------------------------------------------------------ vectors
print('vectors')
a0 = gpd.read_file(RAW / 'geoBoundaries-PRY-ADM0_simplified.geojson').to_crs(4326)
a0[['geometry']].to_file(DATA / 'paraguay.geojson', driver='GeoJSON', COORDINATE_PRECISION=4)
a1 = gpd.read_file(RAW / 'geoBoundaries-PRY-ADM1_simplified.geojson').to_crs(4326)
a1['chaco'] = a1.shapeName.isin(CHACO)
a1[['shapeName', 'chaco', 'geometry']].rename(columns={'shapeName': 'name'}).to_file(
    DATA / 'departamentos.geojson', driver='GeoJSON', COORDINATE_PRECISION=4)
y = ygz.copy()
y['geometry'] = y.geometry.simplify(0.0003, preserve_topology=True)
y[['geometry']].to_file(DATA / 'yguazu.geojson', driver='GeoJSON', COORDINATE_PRECISION=5)
print('done')
