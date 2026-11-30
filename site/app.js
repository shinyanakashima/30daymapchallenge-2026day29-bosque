(() => {
  'use strict';

  // ------------------------------------------------------------------ constants
  const PY_BOUNDS = [[-62.65, -27.6], [-54.25, -19.29]];
  const ZONES = {
    pais: PY_BOUNDS,
    oriental: [[-58.75, -27.6], [-54.25, -22.0]],
    chaco: [[-62.65, -25.4], [-57.4, -19.29]],
    yguazu: [[-55.33, -25.6], [-54.89, -25.25]]
  };
  const MOBILE = () => window.matchMedia('(max-width: 760px)').matches;
  let REDUCED = false;
  try { REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* ignore */ }

  // pixel codes (see scripts/build_data.py)
  const C_FOREST = 100, C_NONFOREST = 101, C_OTHER = 102, C_WATER = 103;
  const COLORS = { forest: '#2f5e3e', nonforest: '#3d3c36', other: '#858c88', water: '#2a4c63' };
  // plasma-like ramp, early years dark violet -> recent years yellow
  const RAMP = ['#3a049a', '#7c02a8', '#b02a8f', '#db5c68', '#f48849', '#febc2a', '#f0f921'];

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  function rampColor(t) {
    const p = Math.max(0, Math.min(1, t)) * (RAMP.length - 1);
    const i = Math.min(RAMP.length - 2, Math.floor(p)), f = p - i;
    const a = hex(RAMP[i]), b = hex(RAMP[i + 1]);
    return a.map((v, k) => Math.round(v + (b[k] - v) * f));
  }
  const yearColor = y => rampColor((y - 2001) / 23);
  const rgb = c => `rgb(${c.join(',')})`;

  // ------------------------------------------------------------------ text
  const T = {
    es: {
      day: 'Día 29 · Raster',
      title: 'Paraguay, píxel a píxel: del bosque al campo, 2001–2024',
      lede: 'Cada píxel de unos 30 m que era bosque en 2000 y hoy es cultivo o pastizal está pintado con el año en que perdió su cobertura arbórea, de 2001 a 2024.',
      slider_label: 'Año', play: 'Reproducir', pause: 'Pausa',
      k_forest: 'Bosque sin pérdida', k_nonforest: 'No era bosque en 2000', k_other: 'Pérdida de bosque, otro uso', k_water: 'Agua',
      z_pais: 'Paraguay', z_oriental: 'Región Oriental', z_chaco: 'Chaco', z_yguazu: 'Yguazú',
      zone_name: { pais: 'Paraguay', oriental: 'la Región Oriental', chaco: 'el Chaco (Región Occidental)', yguazu: 'el distrito de Yguazú' },
      chart_title: z => `Bosque en ${z}`,
      since: p => `${p} desde 2000`,
      hint0: 'Mueve el año o pulsa ▶ para ver cómo se suman los píxeles.',
      hint: (y, a) => `Hasta ${y}: ${a} de bosque pasaron a campo en esta zona.`,
      hint2: (y, a, b) => `2001–2020: ${a} de bosque pasaron a campo. 2021–${y}: ${b} de bosque perdido, sin verificar el uso posterior.`,
      unverified: '2021–2024: uso posterior sin verificar',
      notes_btn: 'Notas y fuentes',
      series: 'Paraguay en el #30DayMapChallenge:', day9: 'Día 9 · Urbano y rural en Yguazú', day26: 'Día 26 · Paraguay, dibujado por el agua',
      p_campo: y => `Bosque → campo en ${y}`, p_campo_u: y => `Bosque perdido en ${y} (uso posterior no verificado)`,
      p_forest: 'Bosque en 2000, sin pérdida', p_nonforest: 'No era bosque en 2000', p_other: 'Bosque perdido; en 2021 no era cultivo ni pastizal', p_water: 'Agua',
      ha: 'ha', mha: 'millones de ha', locale: 'es-PY',
      notes: s => `
<h2>Notas y fuentes</h2>
<h3>Qué muestra el mapa</h3>
<p>Cada píxel (rejilla de 0,00025°, unos 28 × 25 m) se clasifica así:</p>
<ul>
<li><b>Año (2001–2024)</b>: el píxel tenía al menos 30 % de cobertura arbórea en 2000, registra pérdida de cobertura arbórea en ese año y, en ESA WorldCover 2021, es <i>cultivo</i> o <i>pastizal</i>. Para pérdidas de 2021 a 2024 no hay un mapa posterior con el que comprobar el uso, por lo que se cuentan todas.</li>
<li><b>Bosque sin pérdida</b>: al menos 30 % de cobertura arbórea en 2000 y ninguna pérdida registrada hasta 2024.</li>
<li><b>Pérdida de bosque, otro uso</b>: bosque en 2000 con pérdida entre 2001 y 2020 que en 2021 no es cultivo ni pastizal (por ejemplo, vegetación en recuperación, matorral o suelo desnudo).</li>
<li><b>No era bosque en 2000</b>: menos de 30 % de cobertura arbórea en 2000.</li>
</ul>
<p>La superficie de bosque de la gráfica es la superficie con al menos 30 % de cobertura arbórea en 2000 menos la pérdida acumulada. No incluye la ganancia de cobertura arbórea.</p>

<h3>Advertencias</h3>
<ul>
<li>Los datos son clasificaciones de imágenes satelitales (Landsat y Sentinel) y contienen errores de clasificación. El año de cambio es una estimación obtenida con las reglas descritas arriba, no una observación en el terreno.</li>
<li>«Cobertura arbórea» no es lo mismo que la definición legal o forestal de bosque en Paraguay. El umbral de 30 % es una elección de este mapa.</li>
<li>WorldCover no distingue entre pastura cultivada y pastizal natural; ambos se cuentan como «campo».</li>
<li>Las cifras son superficies de píxeles y pueden diferir de las estadísticas oficiales.</li>
</ul>

<h3>Cifras por zona (2000 → 2024)</h3>
${s}

<h3>Fuentes</h3>
<ul>
<li>Hansen, M. C. et al. (2013). High-Resolution Global Maps of 21st-Century Forest Cover Change. <i>Science</i> 342: 850–853. Global Forest Change 2000–2024, versión 1.12 (capas treecover2000, lossyear y datamask). <a href="https://glad.earthengine.app/view/global-forest-change">glad.earthengine.app</a> · CC BY 4.0 · obtenido el 30 nov 2026.</li>
<li>Zanaga, D. et al. (2022). ESA WorldCover 10 m 2021 v200. <a href="https://doi.org/10.5281/zenodo.7254221">doi:10.5281/zenodo.7254221</a> · © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · CC BY 4.0 · obtenido el 30 nov 2026.</li>
<li>Límites nacional, departamentales y distritales: geoBoundaries gbOpen PRY ADM0/ADM1/ADM2 (fuente: Dirección General de Estadística, Encuestas y Censos, 2012), build 9469f09 · CC BY 4.0. Runfola, D. et al. (2020). <i>PLOS ONE</i> 15(4): e0231866.</li>
<li>Países vecinos: Natural Earth 1:10m (dominio público).</li>
<li>Mapa: MapLibre GL JS. Tipografía: Noto Sans (OFL).</li>
</ul>`
    },
    en: {
      day: 'Day 29 · Raster',
      title: 'Paraguay, pixel by pixel: from forest to farmland, 2001–2024',
      lede: 'Every ~30 m pixel that was forest in 2000 and is cropland or grassland today is painted with the year it lost its tree cover, from 2001 to 2024.',
      slider_label: 'Year', play: 'Play', pause: 'Pause',
      k_forest: 'Forest without loss', k_nonforest: 'Not forest in 2000', k_other: 'Forest loss, other use', k_water: 'Water',
      z_pais: 'Paraguay', z_oriental: 'Eastern Region', z_chaco: 'Chaco', z_yguazu: 'Yguazú',
      zone_name: { pais: 'Paraguay', oriental: 'the Eastern Region', chaco: 'the Chaco (Western Region)', yguazu: 'Yguazú district' },
      chart_title: z => `Forest in ${z}`,
      since: p => `${p} since 2000`,
      hint0: 'Move the year or press ▶ to watch the pixels add up.',
      hint: (y, a) => `By ${y}: ${a} of forest had become farmland in this area.`,
      hint2: (y, a, b) => `2001–2020: ${a} of forest became farmland. 2021–${y}: ${b} of forest lost, later use not checked.`,
      unverified: '2021–2024: later use not checked',
      notes_btn: 'Notes and sources',
      series: 'Paraguay in the #30DayMapChallenge:', day9: 'Day 9 · Urban and Rural in Yguazú', day26: 'Day 26 · Paraguay drawn by water',
      p_campo: y => `Forest → farmland in ${y}`, p_campo_u: y => `Forest lost in ${y} (later use not checked)`,
      p_forest: 'Forest in 2000, no loss', p_nonforest: 'Not forest in 2000', p_other: 'Forest lost; not cropland or grassland in 2021', p_water: 'Water',
      ha: 'ha', mha: 'million ha', locale: 'en-US',
      notes: s => `
<h2>Notes and sources</h2>
<h3>What the map shows</h3>
<p>Each pixel (0.00025° grid, about 28 × 25 m) is classified as follows:</p>
<ul>
<li><b>Year (2001–2024)</b>: the pixel had at least 30% tree canopy cover in 2000, shows tree cover loss in that year and is <i>cropland</i> or <i>grassland</i> in ESA WorldCover 2021. For losses from 2021 to 2024 there is no later map to check the land use against, so all of them are counted.</li>
<li><b>Forest without loss</b>: at least 30% tree cover in 2000 and no loss recorded up to 2024.</li>
<li><b>Forest loss, other use</b>: forest in 2000 with loss between 2001 and 2020 that is neither cropland nor grassland in 2021 (for example regrowing vegetation, shrubland or bare soil).</li>
<li><b>Not forest in 2000</b>: less than 30% tree cover in 2000.</li>
</ul>
<p>The forest area in the chart is the area with at least 30% tree cover in 2000 minus the cumulative loss. Tree cover gain is not included.</p>

<h3>Caveats</h3>
<ul>
<li>The data are classifications of satellite imagery (Landsat and Sentinel) and contain misclassifications. The year of change is an estimate obtained with the rules above, not a field observation.</li>
<li>“Tree cover” is not the same as Paraguay's legal or forestry definition of forest. The 30% threshold is a choice made for this map.</li>
<li>WorldCover does not separate planted pasture from natural grassland; both count as “farmland”.</li>
<li>Figures are pixel areas and may differ from official statistics.</li>
</ul>

<h3>Figures by area (2000 → 2024)</h3>
${s}

<h3>Sources</h3>
<ul>
<li>Hansen, M. C. et al. (2013). High-Resolution Global Maps of 21st-Century Forest Cover Change. <i>Science</i> 342: 850–853. Global Forest Change 2000–2024, version 1.12 (treecover2000, lossyear and datamask layers). <a href="https://glad.earthengine.app/view/global-forest-change">glad.earthengine.app</a> · CC BY 4.0 · retrieved 30 Nov 2026.</li>
<li>Zanaga, D. et al. (2022). ESA WorldCover 10 m 2021 v200. <a href="https://doi.org/10.5281/zenodo.7254221">doi:10.5281/zenodo.7254221</a> · © ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium · CC BY 4.0 · retrieved 30 Nov 2026.</li>
<li>National, department and district boundaries: geoBoundaries gbOpen PRY ADM0/ADM1/ADM2 (source: Dirección General de Estadística, Encuestas y Censos, 2012), build 9469f09 · CC BY 4.0. Runfola, D. et al. (2020). <i>PLOS ONE</i> 15(4): e0231866.</li>
<li>Neighbouring countries: Natural Earth 1:10m (public domain).</li>
<li>Map: MapLibre GL JS. Typeface: Noto Sans (OFL).</li>
</ul>`
    }
  };

  // ------------------------------------------------------------------ state
  let lang = 'es';
  try {
    const q = new URLSearchParams(location.search).get('lang');
    lang = (q === 'en' || q === 'es') ? q : (localStorage.getItem('lang') || 'es');
    if (lang !== 'en') lang = 'es';
  } catch (e) { /* storage unavailable */ }
  let cut = 2024, zone = 'pais', stats = null, tilesMeta = null, timer = null;
  const t = () => T[lang];
  const nf = (n, d = 0) => new Intl.NumberFormat(t().locale, { maximumFractionDigits: d, minimumFractionDigits: d }).format(n);
  const pc = v => lang === 'es' ? `${v} %` : `${v}%`;
  const area = ha => ha >= 1e6 ? `${nf(ha / 1e6, 2)} ${t().mha}` : `${nf(Math.round(ha / 10) * 10)} ${t().ha}`;

  // ------------------------------------------------------------------ pixel tiles
  // Tiles are grayscale PNGs whose value is the pixel code. They are decoded and recoloured in the browser,
  // so the year slider only changes a lookup table.
  const raw = new Map();
  function rawTile(path) {
    let p = raw.get(path);
    if (!p) {
      p = fetch(path).then(r => { if (!r.ok) throw new Error(path); return r.blob(); })
        .then(b => createImageBitmap(b, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))
        .then(bmp => {
          const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext('2d', { willReadFrequently: true });
          g.drawImage(bmp, 0, 0);
          const d = g.getImageData(0, 0, bmp.width, bmp.height).data, v = new Uint8Array(bmp.width * bmp.height);
          for (let i = 0; i < v.length; i++) v[i] = d[i * 4];
          p.value = v;
          return v;
        });
      raw.set(path, p);
      if (raw.size > 1500) raw.delete(raw.keys().next().value);
    }
    return p;
  }

  const luts = new Map();
  function lut(c) {
    if (luts.has(c)) return luts.get(c);
    const L = new Uint8ClampedArray(256 * 4);
    const set = (k, col, a = 255) => { L[k * 4] = col[0]; L[k * 4 + 1] = col[1]; L[k * 4 + 2] = col[2]; L[k * 4 + 3] = a; };
    const forest = hex(COLORS.forest);
    for (let k = 1; k <= 24; k++) set(k, 2000 + k <= c ? yearColor(2000 + k) : forest);
    set(C_FOREST, forest); set(C_NONFOREST, hex(COLORS.nonforest)); set(C_OTHER, hex(COLORS.other)); set(C_WATER, hex(COLORS.water));
    luts.set(c, L);
    return L;
  }

  maplibregl.addProtocol('px', async (params) => {
    const m = params.url.match(/^px:\/\/(\w+)\/(\d+)\/(\d+)\/(\d+)\?c=(\d+)$/);
    const v = await rawTile(`tiles/${m[1]}/${m[2]}/${m[3]}/${m[4]}.png`);
    const L = lut(+m[5]), n = Math.sqrt(v.length);
    const img = new ImageData(n, n), d = img.data;
    for (let i = 0; i < v.length; i++) {
      const k = v[i] * 4, j = i * 4;
      d[j] = L[k]; d[j + 1] = L[k + 1]; d[j + 2] = L[k + 2]; d[j + 3] = L[k + 3];
    }
    const c = new OffscreenCanvas(n, n);
    c.getContext('2d').putImageData(img, 0, 0);
    const blob = await c.convertToBlob({ type: 'image/png' });
    return { data: await blob.arrayBuffer() };
  });

  // ------------------------------------------------------------------ map
  const map = new maplibregl.Map({
    container: 'map',
    style: { version: 8, glyphs: 'fonts/{fontstack}/{range}.pbf', sources: {},
      layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#101315' } }] },
    bounds: PY_BOUNDS, fitBoundsOptions: { padding: padding() }, minZoom: 3, maxZoom: 15,
    attributionControl: false, dragRotate: false, pitchWithRotate: false
  });
  map.touchZoomRotate.disableRotation();
  map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  map.addControl(new maplibregl.AttributionControl({ compact: true,
    customAttribution: 'Hansen/UMD/Google/USGS/NASA GFC v1.12 · ESA WorldCover 2021 · geoBoundaries (CC BY 4.0) · Natural Earth' }), 'top-right');

  function padding(fit) {
    if (MOBILE()) return { top: 300, bottom: 130, left: 16, right: 16 };
    return fit ? { top: 50, bottom: 50, left: 410, right: 360 } : { top: 40, bottom: 40, left: 400, right: 120 };
  }
  const getJSON = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
  const LABELS = { type: 'FeatureCollection', features: [
    ['chaco', -60.6, -22.2], ['oriental', -56.1, -23.7], ['BRA', -53.2, -22.0], ['ARG', -60.2, -26.6], ['BOL', -61.6, -19.0]
  ].map(([k, x, y]) => ({ type: 'Feature', properties: { k, label: '' }, geometry: { type: 'Point', coordinates: [x, y] } })) };
  const tileUrl = name => [`px://${name}/{z}/{x}/{y}?c=${cut}`];

  map.on('load', async () => {
    const [land, py, deps, ygz, st, tm] = await Promise.all([
      getJSON('data/land.geojson'), getJSON('data/paraguay.geojson'), getJSON('data/departamentos.geojson'),
      getJSON('data/yguazu.geojson'), getJSON('data/stats.json'), getJSON('data/tiles.json')]);
    stats = st; tilesMeta = tm;

    map.addSource('land', { type: 'geojson', data: land });
    map.addSource('py', { type: 'geojson', data: py });
    map.addSource('deps', { type: 'geojson', data: deps });
    map.addSource('ygz', { type: 'geojson', data: ygz });
    for (const name of ['pais', 'yguazu']) {
      const m = tm[name];
      map.addSource(name, { type: 'raster', tiles: tileUrl(name), tileSize: 256, bounds: m.bounds, minzoom: m.minzoom, maxzoom: m.maxzoom });
    }
    map.addSource('labels', { type: 'geojson', data: LABELS });

    map.addLayer({ id: 'land', type: 'fill', source: 'land', paint: { 'fill-color': '#1b2023' } });
    map.addLayer({ id: 'land-line', type: 'line', source: 'land', paint: { 'line-color': '#394246', 'line-width': 0.6 } });
    map.addLayer({ id: 'pais', type: 'raster', source: 'pais', paint: { 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } });
    map.addLayer({ id: 'yguazu', type: 'raster', source: 'yguazu', minzoom: 11, paint: { 'raster-resampling': 'nearest', 'raster-fade-duration': 0 } });
    map.addLayer({ id: 'deps-line', type: 'line', source: 'deps', paint: {
      'line-color': ['case', ['get', 'chaco'], 'rgba(236,238,233,.32)', 'rgba(236,238,233,.22)'], 'line-width': 0.6 } });
    map.addLayer({ id: 'py-line', type: 'line', source: 'py', paint: { 'line-color': 'rgba(236,238,233,.75)', 'line-width': 1 } });
    map.addLayer({ id: 'ygz-line', type: 'line', source: 'ygz', paint: {
      'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 1, 11, 2], 'line-dasharray': [2, 1.5] } });
    map.addLayer({ id: 'labels', type: 'symbol', source: 'labels', layout: {
      'text-field': ['get', 'label'], 'text-font': ['Noto Sans Medium'], 'text-size': ['match', ['get', 'k'], 'chaco', 13, 'oriental', 12, 11],
      'text-letter-spacing': 0.12, 'text-transform': 'uppercase', 'text-max-width': 8 },
      paint: { 'text-color': ['match', ['get', 'k'], 'chaco', '#f3f4f0', 'oriental', '#f3f4f0', '#7d878b'],
        'text-halo-color': 'rgba(10,12,14,.85)', 'text-halo-width': 1.4 }, maxzoom: 8 });
    map.addSource('ygz-pt', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [-55.06, -25.47] } } });
    map.addLayer({ id: 'ygz-label', type: 'symbol', source: 'ygz-pt', layout: {
      'text-field': 'Yguazú', 'text-font': ['Noto Sans Medium'], 'text-size': 12, 'symbol-placement': 'point' },
      paint: { 'text-color': '#fff', 'text-halo-color': 'rgba(10,12,14,.9)', 'text-halo-width': 1.4 }, minzoom: 6.5 });

    applyLang();
    renderChart();
    const attrib = document.querySelector('.maplibregl-ctrl-attrib');
    if (attrib) attrib.classList.remove('maplibregl-compact-show');
  });

  function setCut(c) {
    cut = c;
    document.getElementById('year').value = c;
    document.getElementById('year-out').textContent = c;
    if (map.getSource('pais')) {
      map.getSource('pais').setTiles(tileUrl('pais'));
      map.getSource('yguazu').setTiles(tileUrl('yguazu'));
    }
    renderChart();
  }

  // ------------------------------------------------------------------ probe (value under the pointer)
  const probe = document.getElementById('probe');
  function valueAt(ll) {
    if (!tilesMeta) return null;
    const zf = map.getZoom();
    const b = tilesMeta.yguazu.bounds;
    const inY = ll.lng >= b[0] && ll.lng <= b[2] && ll.lat >= b[1] && ll.lat <= b[3];
    const name = zf >= 11 && inY ? 'yguazu' : 'pais';
    const m = tilesMeta[name];
    const z = Math.max(m.minzoom, Math.min(m.maxzoom, Math.floor(zf)));
    const n = 2 ** z, s = Math.sin(ll.lat * Math.PI / 180);
    const xf = (ll.lng + 180) / 360 * n, yf = (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n;
    const x = Math.floor(xf), y = Math.floor(yf);
    const p = raw.get(`tiles/${name}/${z}/${x}/${y}.png`);
    if (!p || !p.value) return null;
    return p.value[Math.floor((yf - y) * 256) * 256 + Math.floor((xf - x) * 256)];
  }
  function showProbe(e) {
    const v = valueAt(e.lngLat);
    if (!v) { probe.hidden = true; return; }
    let col, txt;
    if (v <= 24) { const y = 2000 + v; col = rgb(yearColor(y)); txt = y > 2020 ? t().p_campo_u(y) : t().p_campo(y); }
    else if (v === C_FOREST) { col = COLORS.forest; txt = t().p_forest; }
    else if (v === C_NONFOREST) { col = COLORS.nonforest; txt = t().p_nonforest; }
    else if (v === C_OTHER) { col = COLORS.other; txt = t().p_other; }
    else { col = COLORS.water; txt = t().p_water; }
    probe.innerHTML = `<i style="background:${col}"></i>${txt}`;
    probe.style.left = `${e.point.x}px`; probe.style.top = `${e.point.y}px`;
    probe.hidden = false;
  }
  map.on('mousemove', e => { if (!MOBILE()) showProbe(e); });
  map.on('mouseout', () => { probe.hidden = true; });
  map.on('click', showProbe);
  map.on('movestart', () => { if (MOBILE()) probe.hidden = true; });

  // ------------------------------------------------------------------ chart
  function renderChart() {
    if (!stats) return;
    const s = stats.regions[zone], yrs = stats.years, f = s.forest_ha;
    const i = cut - yrs[0];
    document.getElementById('chart-title').textContent = t().chart_title(t().zone_name[zone]);
    const pct = (f[i] / f[0] - 1) * 100;
    document.getElementById('chart-val').innerHTML =
      `${area(f[i])} <small>· ${cut} · ${t().since(pc(`${pct <= 0 ? '−' : '+'}${nf(Math.abs(pct), 1)}`))}</small>`;
    const sum = (a, b) => a + b;
    const campo = s.campo_ha.slice(0, Math.min(i, 20)).reduce(sum, 0);
    document.getElementById('year-hint').textContent = cut === 2000 ? t().hint0
      : cut <= 2020 ? t().hint(cut, area(campo)) : t().hint2(cut, area(campo), area(s.campo_ha.slice(20, i).reduce(sum, 0)));

    const W = 300, H = 96, L = 4, R = 4, Tp = 6, B = 16;
    const lo = Math.min(...f), hi = Math.max(...f), pad = (hi - lo) * 0.08 || 1;
    const X = k => L + (W - L - R) * k / (f.length - 1);
    const Y = v => Tp + (H - Tp - B) * (1 - (v - (lo - pad)) / (hi - lo + 2 * pad));
    const pts = f.map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`);
    const area0 = `M${X(0)},${H - B} L${pts.join(' L')} L${X(f.length - 1)},${H - B} Z`;
    const done = f.slice(0, i + 1).map((v, k) => `${X(k).toFixed(1)},${Y(v).toFixed(1)}`);
    const ticks = [2000, 2008, 2016, 2024].map(y => `<text x="${X(y - 2000)}" y="${H - 3}" text-anchor="${y === 2000 ? 'start' : y === 2024 ? 'end' : 'middle'}">${y}</text>`).join('');
    document.getElementById('chart').innerHTML = `
      <path d="${area0}" fill="rgba(47,94,62,.35)"/>
      <polyline points="${pts.join(' ')}" fill="none" stroke="#56715f" stroke-width="1.5"/>
      <polyline points="${done.join(' ')}" fill="none" stroke="#9fd3a8" stroke-width="2"/>
      <line x1="${X(i)}" x2="${X(i)}" y1="${Tp}" y2="${H - B}" stroke="${rgb(cut > 2000 ? yearColor(cut) : [200, 200, 200])}" stroke-width="1"/>
      <circle cx="${X(i)}" cy="${Y(f[i])}" r="3.5" fill="${rgb(cut > 2000 ? yearColor(cut) : [200, 200, 200])}" stroke="#14181b" stroke-width="1"/>
      ${ticks}`;
    document.getElementById('chart').setAttribute('aria-label', `${t().chart_title(t().zone_name[zone])}: ${area(f[0])} (2000) → ${area(f[f.length - 1])} (2024)`);
  }

  // ------------------------------------------------------------------ language
  function applyLang() {
    document.documentElement.lang = lang;
    document.title = t().title;
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const v = t()[el.dataset.i18n];
      if (typeof v === 'string') el.textContent = v;
    });
    document.querySelectorAll('.lang button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === lang)));
    document.getElementById('play').setAttribute('aria-label', timer ? t().pause : t().play);
    document.getElementById('ramp-note').textContent = t().unverified;
    document.getElementById('keys').innerHTML = [['forest', 'k_forest'], ['nonforest', 'k_nonforest'], ['other', 'k_other'], ['water', 'k_water']]
      .map(([c, k]) => `<span class="key"><i style="background:${COLORS[c]}"></i>${t()[k]}</span>`).join('');
    if (map.getSource('labels')) {
      const names = { es: { chaco: 'Chaco', oriental: 'Región Oriental', BRA: 'Brasil', ARG: 'Argentina', BOL: 'Bolivia' },
                      en: { chaco: 'Chaco', oriental: 'Eastern Region', BRA: 'Brazil', ARG: 'Argentina', BOL: 'Bolivia' } }[lang];
      LABELS.features.forEach(f => { f.properties.label = names[f.properties.k]; });
      map.getSource('labels').setData(LABELS);
    }
    renderChart();
    try { localStorage.setItem('lang', lang); } catch (e) { /* ignore */ }
  }

  function notesHTML() {
    if (!stats) return t().notes('');
    const head = lang === 'es'
      ? ['Zona', 'Bosque 2000', 'Bosque 2024', 'Cambio', 'A campo']
      : ['Area', 'Forest 2000', 'Forest 2024', 'Change', 'To farmland'];
    const rows = ['pais', 'oriental', 'chaco', 'yguazu'].map(k => {
      const s = stats.regions[k], f0 = s.forest_ha[0], f1 = s.forest_ha[s.forest_ha.length - 1];
      const c = s.campo_ha.reduce((a, b) => a + b, 0);
      const kha = v => nf(v / 1e3, f0 < 1e5 ? 1 : 0);
      return `<tr><td>${t()['z_' + k]}</td><td class="n">${kha(f0)}</td><td class="n">${kha(f1)}</td>` +
        `<td class="n">${pc('−' + nf((1 - f1 / f0) * 100, 1))}</td><td class="n">${kha(c)}</td></tr>`;
    }).join('');
    const unit = lang === 'es'
      ? 'Miles de ha. «A campo» suma los píxeles con año de 2001 a 2024; los de 2021–2024 no se verificaron con WorldCover.'
      : 'Thousand ha. “To farmland” adds up the pixels with a year from 2001 to 2024; those from 2021–2024 were not checked against WorldCover.';
    return t().notes(`<table><thead><tr>${head.map((h, i) => `<th${i ? ' class="n"' : ''}>${h}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table><p class="sub">${unit}</p>`);
  }

  // ------------------------------------------------------------------ controls
  const ramp = Array.from({ length: 24 }, (_, k) => `${rgb(yearColor(2001 + k))} ${(k / 24 * 100).toFixed(2)}% ${((k + 1) / 24 * 100).toFixed(2)}%`);
  document.getElementById('ramp-bar').style.background = `linear-gradient(90deg, ${ramp.join(', ')})`;

  document.querySelectorAll('.lang button').forEach(b => b.addEventListener('click', () => { lang = b.dataset.lang; applyLang(); }));
  let pending = null;
  document.getElementById('year').addEventListener('input', e => {
    stop();
    pending = +e.target.value;
    requestAnimationFrame(() => { if (pending !== null) { setCut(pending); pending = null; } });
  });
  function stop() {
    if (timer) { clearInterval(timer); timer = null; }
    const b = document.getElementById('play');
    b.setAttribute('aria-pressed', 'false'); b.textContent = '▶'; b.setAttribute('aria-label', t().play);
  }
  document.getElementById('play').addEventListener('click', () => {
    if (timer) { stop(); return; }
    const b = document.getElementById('play');
    b.setAttribute('aria-pressed', 'true'); b.textContent = '❚❚'; b.setAttribute('aria-label', t().pause);
    let y = cut >= 2024 ? 2000 : cut;
    setCut(y);
    timer = setInterval(() => {
      y += 1;
      setCut(y);
      if (y >= 2024) stop();
    }, REDUCED ? 900 : 550);
  });
  document.querySelectorAll('.zones button').forEach(b => b.addEventListener('click', () => {
    zone = b.dataset.zone;
    document.querySelectorAll('.zones button').forEach(o => o.setAttribute('aria-checked', String(o === b)));
    map.fitBounds(ZONES[zone], { padding: padding(true), duration: REDUCED ? 0 : 1600 });
    renderChart();
  }));
  const dlg = document.getElementById('notes');
  document.getElementById('open-notes').addEventListener('click', () => {
    document.getElementById('notes-body').innerHTML = notesHTML();
    dlg.showModal();
  });
  applyLang();
})();
