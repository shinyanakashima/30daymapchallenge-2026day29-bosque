# Paraguay, píxel a píxel: del bosque al campo / Paraguay, pixel by pixel: from forest to farmland

#30DayMapChallenge 2026 · Día 29 / Day 29: **Raster** — “Do something cool with pixels.”

**https://shinyanakashima.github.io/30daymapchallenge-2026day29-bosque/**

![Mapa del año en que el bosque pasó a campo en Paraguay](docs/screenshot.png)

## Español

Cada píxel de unos 30 m que era bosque en 2000 y hoy es cultivo o pastizal está pintado con el año en que perdió su cobertura arbórea, de 2001 (violeta) a 2024 (amarillo). En una sola imagen se superponen 24 años de cambio.

- El deslizador recorre los años: los píxeles que cambiaron después del año elegido se muestran todavía como bosque. ▶ reproduce la secuencia.
- Elige **Paraguay**, **Región Oriental**, **Chaco** o **Yguazú** para acercar el mapa a esa zona y ver en la gráfica cómo cambió su superficie de bosque.
- Pasa el puntero (o toca) sobre el mapa para ver la categoría y el año de cada píxel.
- Las teselas guardan en cada píxel un código (año o categoría) y el navegador las colorea en el momento; por eso el deslizador solo cambia la tabla de colores.

## English

Every ~30 m pixel that was forest in 2000 and is cropland or grassland today is painted with the year it lost its tree cover, from 2001 (violet) to 2024 (yellow). Twenty-four years of change are stacked in one image.

- The slider steps through the years: pixels that changed after the selected year are still shown as forest. ▶ plays the sequence.
- Choose **Paraguay**, **Eastern Region**, **Chaco** or **Yguazú** to zoom to that area and see its forest area in the chart.
- Hover (or tap) the map to read the category and year of each pixel.
- Each tile stores a code (year or category) per pixel and the browser colours it on the fly, so the slider only changes the colour table.

The page opens in Spanish; use the ES / EN switch or `?lang=en`.

## 日本語

2000年に森だった約30mのピクセルのうち、いまは農地か草地（牧草地を含む）になっているものを、樹冠が失われた年（2001年＝紫 〜 2024年＝黄）で塗り分けた地図です。24年分の変化が1枚の画像に重なっています。

- スライダーで年を動かすと、選んだ年より後に変わったピクセルは森として表示されます。▶ で順に再生します。
- 「Paraguay」「Región Oriental（東部）」「Chaco（西部）」「Yguazú」を選ぶと、その範囲へ移動し、森の面積の推移をグラフに表示します。Yguazú は Day 9 の作品の場所です。
- 地図上にポインタを置く（タップする）と、そのピクセルの区分と年を表示します。
- タイルには各ピクセルの区分コード（年または区分）を入れておき、ブラウザで色を付けています。スライダーは色の対応表だけを切り替えます。

### Paraguay en el #30DayMapChallenge 2026

- Día 9 · Urbano y rural en Yguazú — https://shinyanakashima.github.io/30daymapchallenge-2026day9-campo-ciudad/
- Día 26 · Paraguay, dibujado por el agua — https://shinyanakashima.github.io/30daymapchallenge-2026day26-cuencas/

## Resultados / Results / 結果

Bosque = cobertura arbórea ≥ 30 % en 2000. Superficie en miles de ha (área de píxeles).
Forest = tree canopy cover ≥ 30% in 2000. Areas in thousand ha (pixel area).

| Zona / Area | Bosque 2000 | Bosque 2024 | Cambio | A campo 2001–2020 | Pérdida 2021–2024 (sin verificar) | Otra pérdida 2001–2020 |
|---|---:|---:|---:|---:|---:|---:|
| Paraguay | 24 489 | 17 209 | −29,7 % | 3 591 | 960 | 2 729 |
| Región Oriental | 6 509 | 4 883 | −25,0 % | 908 | 227 | 490 |
| Chaco (Región Occidental) | 17 980 | 12 325 | −31,4 % | 2 683 | 733 | 2 239 |
| Distrito de Yguazú | 22,1 | 18,8 | −15,0 % | 2,5 | 0,1 | 0,7 |

Región Oriental / Chaco: departamentos Presidente Hayes, Boquerón y Alto Paraguay = Chaco; el resto = Región Oriental. Yguazú: distrito YGUAZU de geoBoundaries ADM2.

## Método / Method / 変化の年の求め方

Rejilla de Hansen GFC (0,00025°, unos 28 × 25 m en Paraguay), recortada a −62,70…−54,20° E, −27,65…−19,25° N.

1. **Bosque en 2000**: `treecover2000 ≥ 30` y `datamask = 1` (tierra).
2. **Año de pérdida**: `lossyear` de Hansen (1–24 = 2001–2024). Hansen registra un solo año por píxel (la primera pérdida de cobertura arbórea), por lo que no hay cambios de ida y vuelta que filtrar.
3. **Uso posterior**: ESA WorldCover 2021 (10 m) remuestreado a la rejilla de Hansen por moda. Para pérdidas de 2001–2020, el píxel cuenta como «del bosque al campo» solo si en 2021 es *Cropland* (40) o *Grassland* (30); si no, se clasifica como «pérdida de bosque, otro uso». Esta comprobación hace de condición de persistencia: el terreno seguía abierto al menos hasta 2021. Para pérdidas de 2021–2024 no hay un mapa posterior y se cuentan todas como cambio (se indica en el mapa y en la gráfica).
4. **Categorías** de cada píxel: año 2001–2024 · bosque sin pérdida · pérdida de bosque, otro uso · no era bosque en 2000 · agua (`datamask = 2`) · sin datos / fuera de Paraguay.
5. **Superficie de bosque por año** = bosque 2000 − pérdida acumulada (a campo + otra). No se suma la ganancia de cobertura arbórea. Las superficies se calculan con el área real de cada fila de píxeles (radio autálico 6 371 007,2 m).
6. **Teselas**: XYZ en EPSG:3857, PNG en escala de grises cuyo valor es el código del píxel. Paraguay entero hasta el zoom 10 (moda); alrededores de Yguazú (−55,45…−54,75° E, −25,70…−25,15° N) en los zooms 11–13. Unas 1 300 teselas, 11 MB.

English: forest = treecover2000 ≥ 30% on land; the change year is Hansen's `lossyear`; for losses in 2001–2020 the pixel counts as “forest to farmland” only if ESA WorldCover 2021 shows cropland or grassland (this also acts as a persistence check); losses in 2021–2024 cannot be checked against a later map and are all counted. Forest area per year = forest 2000 minus cumulative loss.

日本語：2000年の樹冠被覆率30%以上（陸地）を森とし、変化の年は Hansen の `lossyear`（樹冠が最初に失われた年）。Hansen は1ピクセルに1つの年しか持たないため、一度だけ変わって戻る揺れは元データの段階で入っていない。2001〜2020年の消失は、ESA WorldCover 2021 で農地（Cropland）か草地（Grassland）のときだけ「森から campo へ」とし、それ以外は「その他の消失」とした（2021年まで開けた土地のままだったことの確認を兼ねる）。2021〜2024年の消失は、それ以降の土地被覆図がないため確認せずにすべて数え、画面とグラフにその旨を示した。年ごとの森の面積は、2000年の森から累積の消失を引いた値（樹冠の回復は足していない）。

## Notas / Notes / 注記

- Los datos son clasificaciones de imágenes satelitales y contienen errores de clasificación. El año de cambio es una estimación obtenida con las reglas anteriores.
  The data are classifications of satellite imagery and contain misclassifications. The year of change is an estimate obtained with the rules above.
  土地被覆・樹冠消失は衛星画像からの分類で、誤分類を含む。変化の年は上の条件で求めた推定である。
- «Cobertura arbórea» no equivale a la definición legal de bosque en Paraguay; el umbral de 30 % es una elección de este mapa. WorldCover no distingue pastura cultivada de pastizal natural.
  “Tree cover” is not Paraguay's legal definition of forest; the 30% threshold is a choice of this map. WorldCover does not separate planted pasture from natural grassland.
  「樹冠被覆」はパラグアイの法令上の森林の定義とは異なり、30% の閾値はこの地図での選択である。WorldCover は牧草地と自然草地を区別しない。
- Las cifras son superficies de píxeles y pueden diferir de las estadísticas oficiales.
  Figures are pixel areas and may differ from official statistics.
  面積はピクセルの集計で、公式統計とは一致しない場合がある。

## Datos y fuentes / Data and sources

| Capa / Layer | Fuente / Source | Licencia / Terms | Obtenido / Retrieved |
|---|---|---|---|
| Cobertura arbórea 2000, año de pérdida, máscara de datos | Hansen/UMD/Google/USGS/NASA, Global Forest Change 2000–2024 v1.12 (`treecover2000`, `lossyear`, `datamask`; teselas 10S_070W, 10S_060W, 20S_070W, 20S_060W) — https://storage.googleapis.com/earthenginepartners-hansen/GFC-2024-v1.12/download.html | CC BY 4.0 | 2026-11-30 |
| Cobertura del suelo 2021 | ESA WorldCover 10 m 2021 v200 (12 teselas S21–S30 × W057–W063) — https://esa-worldcover.org/ | CC BY 4.0 | 2026-11-30 |
| Límites nacional, departamentales y del distrito de Yguazú | geoBoundaries gbOpen PRY ADM0 / ADM1 / ADM2, build 9469f09 (fuente: Dirección General de Estadística, Encuestas y Censos, 2012) — https://www.geoboundaries.org/ | CC BY 4.0 | 2026-11-30 |
| Países vecinos | Natural Earth 1:10m Admin 0 (mismo archivo que el Día 26) — https://www.naturalearthdata.com/ | Dominio público | 2026-11-08 |

Citas / Citations:

- Hansen, M. C., Potapov, P. V., Moore, R., et al. (2013). High-Resolution Global Maps of 21st-Century Forest Cover Change. *Science*, 342(6160), 850–853. https://doi.org/10.1126/science.1244693
- Zanaga, D., Van De Kerchove, R., Daems, D., et al. (2022). ESA WorldCover 10 m 2021 v200. https://doi.org/10.5281/zenodo.7254221 — © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium.
- Runfola, D. et al. (2020). geoBoundaries: A global database of political administrative boundaries. *PLOS ONE*, 15(4), e0231866. https://doi.org/10.1371/journal.pone.0231866

Map library: MapLibre GL JS 4.7.1 (BSD-3-Clause, `site/vendor/maplibre-gl/LICENSE.txt`). Label typeface: Noto Sans (SIL Open Font License, `site/fonts/OFL.txt`).

### Sobre MapBiomas Paraguay

MapBiomas Paraguay publica mapas anuales de cobertura y uso del suelo (Colección 3, 1985–2025) bajo licencia CC BY 4.0, que distinguen pastura y agricultura desde 1985. Al 30 de noviembre de 2026 la Colección 3 solo se distribuye a través de Google Earth Engine y los enlaces de descarga directa de GeoTIFF de la Colección 2 no eran accesibles (HTTP 403), por lo que este mapa usa Hansen GFC y ESA WorldCover, que se descargan sin cuenta.

MapBiomas Paraguay の土地被覆図（Collection 3、1985〜2025年、CC BY 4.0）は、2026年11月30日時点で Google Earth Engine 経由でのみ配布されており、Collection 2 の GeoTIFF 直接ダウンロードのリンクも HTTP 403 で取得できなかった。このため本作品は、アカウントなしで取得できる Hansen GFC と ESA WorldCover を使っている。

## Estructura / Structure

```
site/                   sitio estático publicado en GitHub Pages
  index.html, app.js, style.css
  tiles/pais/{z}/{x}/{y}.png     z4–10, código por píxel
  tiles/yguazu/{z}/{x}/{y}.png   z11–13
  data/                 estadísticas, límites, metadatos de teselas
  fonts/, vendor/       tipografía y MapLibre GL JS
scripts/build_data.py   genera site/tiles y site/data a partir de los datos originales
docs/screenshot.png
```

## Reproducir / Reproduce / 再現手順

Python 3 con rasterio, numpy, geopandas, pyogrio, shapely y Pillow.

```
pip install rasterio numpy geopandas pyogrio shapely pillow
```

Descargar los datos originales en `RAW_DIR`:

```
mkdir -p RAW_DIR/hansen RAW_DIR/wc
for v in treecover2000 lossyear datamask; do for t in 10S_070W 10S_060W 20S_070W 20S_060W; do
  curl -fo RAW_DIR/hansen/Hansen_GFC-2024-v1.12_${v}_${t}.tif https://storage.googleapis.com/earthenginepartners-hansen/GFC-2024-v1.12/Hansen_GFC-2024-v1.12_${v}_${t}.tif
done; done
for la in S21 S24 S27 S30; do for lo in W063 W060 W057; do
  curl -fo RAW_DIR/wc/ESA_WorldCover_10m_2021_v200_${la}${lo}_Map.tif https://esa-worldcover.s3.eu-central-1.amazonaws.com/v200/2021/map/ESA_WorldCover_10m_2021_v200_${la}${lo}_Map.tif
done; done
for l in ADM0 ADM1 ADM2; do for s in "" _simplified; do
  curl -fLo RAW_DIR/geoBoundaries-PRY-${l}${s}.geojson https://media.githubusercontent.com/media/wmgeolab/geoBoundaries/9469f09/releaseData/gbOpen/PRY/${l}/geoBoundaries-PRY-${l}${s}.geojson
done; done
```

Generar teselas y estadísticas (el script procesa la rejilla por franjas para limitar la memoria):

```
python3 scripts/build_data.py RAW_DIR
```

Ver en local:

```
python3 -m http.server -d site 8000
```

## Licencia / License

Código: MIT (ver `LICENSE`). Los datos derivados conservan las licencias de sus fuentes (CC BY 4.0).
