import { base } from '$app/paths';

/**
 * Loads the data files written by the analysis project's
 * notebooks/app/export_news_app_data.ipynb into static/data/.
 * Each file falls back to an empty value so the page still renders
 * if one is missing.
 */
export async function load({ fetch }) {
  const files = {
    countyMap: [
      'county_map.geojson',
      { type: 'FeatureCollection', features: [] },
    ],
    states: ['states.geojson', { type: 'FeatureCollection', features: [] }],
    counties: ['counties.json', []],
    regions: ['regions.json', []],
    regionShares: ['region_shares.json', []],
    trend: ['price_trend.json', { months: [], series: {} }],
    buildNow: ['build_now.json', []],
    meta: ['meta.json', null],
  };

  const entries = await Promise.all(
    Object.entries(files).map(async ([key, [file, fallback]]) => {
      try {
        const res = await fetch(`${base}/data/${file}`);
        return [key, res.ok ? await res.json() : fallback];
      } catch {
        return [key, fallback];
      }
    })
  );

  return {
    showHeader: true,
    showFooter: true,
    ...Object.fromEntries(entries),
  };
}
