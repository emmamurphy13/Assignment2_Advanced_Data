# Built to Sell

A news app about the new homes America's biggest homebuilders have for sale, and how their prices compare with the existing homes around them. Built with the SvelteKit template from ["JOUR 73361: Coding the News"](https://github.com/palewire/cuny-jour-73361-coding-the-news) at the Craig Newmark Graduate School of Journalism, CUNY.

The page has:

- **A county map** of every county where D.R. Horton or Lennar has homes for sale, shaded by how the builders' typical price per square foot compares with existing homes for sale there. Readers can show both builders or one. State borders are drawn over the counties, and the map can't be zoomed out much past the whole country. A search box under the map finds any of the 3,144 counties in the 50 states and D.C., zooms to it, outlines it and shows its details below the map: each builder's homes and prices (Toll Brothers included), or a note that none of the three builders has homes there, and the county's resale market. Clicking a county on the map does the same.
- **The markets with the most national builder activity**: a top-10 table with each county's region, ranked by the most D.R. Horton and Lennar homes for sale or by their share of all homes for sale. Clicking a county shows it on the map.
- **Three charts**: first, where the national builders' homes for sale are by region compared with where Americans live (all three builders together, or one at a time, regions sorted from most to least building); then the new-vs-existing gap by region, and how existing homes' asking prices have changed from a year earlier since 2019, in counties with no, some or the most D.R. Horton and Lennar homes.

The page has no story text: just the headline, the graphics and their source lines.

## Where the data comes from

The data files in `static/data/` are written by `notebooks/app/export_news_app_data.ipynb` in the analysis project (the one with the scrapers and matching notebooks). Nothing in this repository scrapes or analyzes data.

| File                      | What it holds                                                                                                                                        |
| ------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `county_map.geojson`      | The simplified outline of each county with D.R. Horton or Lennar homes, with its figures for both builders together and for each                     |
| `county_outlines.geojson` | The outline of every other county, loaded only when a reader searches for one                                                                        |
| `states.geojson`          | Each state's outline, for the state borders on the map, with its builder homes per 100,000 residents and construction workers' pay for the state map |
| `counties.json`           | One record for every county (3,144): each builder's figures (empty if none), the county's Realtor.com resale figures and its map box                 |
| `regions.json`            | Each builder's median ratio and share of homes cheaper, by Census region                                                                             |
| `region_shares.json`      | The % of each builder's homes for sale in each Census region, and the % of Americans who live there                                                  |
| `price_trend.json`        | Year-over-year change in existing homes' asking price per sq ft since 2019 (median county), by builder presence                                      |
| `build_now.json`          | % of CDBG cities and urban counties at risk under the ROAD to Housing Act's Build Now rule, with and without D.R. Horton or Lennar homes, by region  |
| `meta.json`               | Headline numbers and the dates of the latest scrape and Realtor.com month                                                                            |

In `county_map.geojson`, `f` is the county code, `nm` its name and `ep` existing homes' price per sq ft; then, for each view (`all` = D.R. Horton and Lennar together, `drh`, `len`), `r_` median ratio (new ÷ existing), `n_` homes for sale, `m_` homes compared, `k_` homes cheaper and `pp_` median price per sq ft (e.g. `r_drh`). A builder's keys are missing where it has no homes.

### Updating the data

1. Every Monday at 8:00 a.m., the analysis project's weekly update (`automation/run_weekly_update.sh`) runs the scrapers, the matching and analysis notebooks, and then `notebooks/app/export_news_app_data.ipynb`, which rewrites `static/data/` in this folder. This folder must stay inside the analysis project and be named `built-to-sell`; otherwise change `APP_DIR` in the export notebook's setup cell.
2. To update by hand, run the matching notebooks and then the export notebook.
3. Commit and push. GitHub Pages redeploys automatically.

The headline numbers at the top of the story and on the map come from `meta.json`, so they update with the data. The numbers in the rest of the story text come from the December 2026 analysis and are written into `src/routes/+page.svelte`; re-check them against the notebooks when you update.

## Quick start

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Deployment

Every push to `main` builds and deploys the site to GitHub Pages. In the repository's **Settings > Pages**, set **Source** to **GitHub Actions**. The site will be at `https://<your-github-username>.github.io/<your-repository-name>/`.

## Components added for this story

Each has a Storybook story in `src/stories/Data/` and tests in `src/tests/Data.test.js`:

- `src/lib/components/Data/CountyCard.svelte`: one county's new-home prices next to its resale market.
- `src/lib/components/Data/BarChart.svelte`: horizontal bars out from a zero line, for "% cheaper / % pricier" comparisons.
- `src/lib/components/Data/LineChart.svelte`: lines over time with end labels, a reference line and a hover readout.

Shared number formatting and the map's color bins live in `src/lib/format.js`.

## Documentation

`npm run storybook` opens the component gallery at http://localhost:6006.
