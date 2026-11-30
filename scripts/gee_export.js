// Google Earth Engine Code Editor script.
// Exports the annual land cover maps of MapBiomas Paraguay Collection 3 (1985-2025)
// as multi-band uint8 GeoTIFFs (band i = year 1985 + i) to Google Drive, folder "day29-bosque".
//   pry_c3_lulc_<SCALE>  : whole country, every 3rd native pixel (≈ 90 m)
//   ygz_c3_lulc_30m      : Yguazú district and surroundings at the native 30 m grid
// Pixel values are the original MapBiomas class codes; 0 = no data.

var ASSET = 'projects/mapbiomas-public/assets/paraguay/lulc/collection3/mapbiomas_paraguay_collection3_coverage_v1';
var STEP = 3; // country export: 1 = native 30 m, 3 = ≈ 90 m

var img = ee.Image(ASSET);
var years = ee.List.sequence(1985, 2025).map(function (y) {
  return ee.String('classification_').cat(ee.Number(y).format('%d'));
});
var stack = img.select(years).unmask(0).toByte();
print('bands', stack.bandNames());

var proj = img.projection().getInfo();
var t = proj.transform; // [xScale, xShear, x0, yShear, yScale, y0]
print('native projection', proj);

var country = ee.Geometry.Rectangle([-62.70, -27.65, -54.20, -19.25], null, false);
var yguazu = ee.Geometry.Rectangle([-55.45, -25.70, -54.75, -25.15], null, false);

Export.image.toDrive({
  image: stack,
  description: 'pry_c3_lulc_step' + STEP,
  folder: 'day29-bosque',
  fileNamePrefix: 'pry_c3_lulc_step' + STEP,
  region: country,
  crs: proj.crs,
  crsTransform: [t[0] * STEP, t[1], t[2], t[3], t[4] * STEP, t[5]],
  maxPixels: 1e13,
  fileDimensions: 16384,
  formatOptions: {cloudOptimized: true}
});

Export.image.toDrive({
  image: stack,
  description: 'ygz_c3_lulc_30m',
  folder: 'day29-bosque',
  fileNamePrefix: 'ygz_c3_lulc_30m',
  region: yguazu,
  crs: proj.crs,
  crsTransform: t,
  maxPixels: 1e13,
  formatOptions: {cloudOptimized: true}
});
