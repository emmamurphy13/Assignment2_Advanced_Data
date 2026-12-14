12/9/26

This analysis uses the homes for sale from three of the largest U.S. homebuilders (D.R. Horton, Lennar and Toll Brothers), Realtor.com data on existing homes for sale, and Census data, matched by county.

The data comes from the following sources:

**Homebuilder websites** (scraped by the notebooks in `notebooks/scrapers/`)
- raw_data/dr_horton/dr_horton_available_homes_all_states.csv: every available (quick move-in) home on drhorton.com, with coordinates for each community.
- raw_data/dr_horton/dr_horton_communities_all_states.csv: every D.R. Horton community.
- raw_data/lennar/lennar_available_listings_all_states.csv: every home site for sale on lennar.com, with street addresses and map coordinates.
- raw_data/toll_brothers/toll_brothers_available_listings_all_states.csv: every quick move-in home on tollbrothers.com, with the county.
- Each folder has an `archive/` folder with a dated copy of every run (date in UTC). Toll Brothers' starts Dec. 7, 2026: its Nov. 23 scrape came from an earlier version of the scraper that attached prices to the wrong homes, so it was deleted.

Columns used:
- address, city, state / state_abbr: where the home is. The "city" is the mailing city, which is often not the town the home is actually in.
- lat, lng (D.R. Horton and Lennar): map coordinates (D.R. Horton's are for the community, Lennar's for each home site).
- county (Toll Brothers only): the county the home is in.
- price / price_num, beds, baths, sqft, community: the home itself.
- url: the listing. For Lennar it also holds the real city and community (see Known problems).

**Realtor.com** Real Estate Data Library, "Inventory: Monthly, Core Metrics, County" (https://www.realtor.com/research/data/)
- raw_data/realtor/RDC_Inventory_Core_Metrics_County_History.csv: every county, every month since July 2016 (not saved in git because of its size). `build_county_table.ipynb` downloads a fresh copy every run, so the newest month is always used (Realtor.com adds each month early in the next one).
- raw_data/realtor/realtor_county_core_metrics_<YYYYMM>.csv: one month's rows, saved for each month the analysis has used (202611 = November 2026).
- **Month used:** the latest month in the file, so the weekly run always compares builder prices with the newest Realtor.com figures. November 2026 when the written findings were made; each notebook prints the month it used.
- Existing homes for sale: asking price, price per square foot, size, active and pending listings, days on market, price cuts. Realtor.com leaves out most new construction.

**U.S. Census Bureau**
- raw_data/census/cb_2023_us_county_500k.zip: county boundaries, 2023. https://www2.census.gov/geo/tiger/GENZ2023/shp/ (not saved in git because of its size; `match_builders_to_counties.ipynb` downloads it if missing)
- raw_data/census/cb_2023_us_state_500k.zip: state boundaries, 2023, for the state borders on the news app's map. Same source (downloaded by hand).
- raw_data/census/national_place_by_county2020.txt: every town's name and county. https://www2.census.gov/geo/docs/reference/codes2020/national_place_by_county2020.txt
- raw_data/census/cbsa_county_delineation_sep2018.csv: which metro area each county belongs to (September 2018). https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2018/delineation-files/list1_Sep_2018.xls
- raw_data/census/lennar_geocoded.csv: Lennar addresses turned into coordinates by the Census Geocoder (https://geocoding.geo.census.gov/) in an earlier version of this project. `match_builders_to_counties.ipynb` reads these saved answers for homes without coordinates; it no longer sends new addresses to the Geocoder.
- raw_data/census/sub-est2025.csv: county population, 2020 to 2025. https://www2.census.gov/programs-surveys/popest/datasets/
- raw_data/census/acs5_2024_b24021_earnings_by_occupation.csv: median earnings of construction workers and of all workers, by county and metro (American Community Survey 5-year estimates, 2020 to 2024, table B24021). https://www.census.gov/programs-surveys/acs
- raw_data/census/bps_county/co2016a.txt to co2025a.txt: homes permitted in each county each year, 2016 to 2025 (Building Permits Survey). https://www2.census.gov/econ/bps/County/
- raw_data/census/CO-EST2019-ANNHU.csv and CO-EST2025-HU.csv: housing units in each county, 2010 to 2019 and 2020 to 2025 (Census estimates). The Census publishes them as Excel files (`CO-EST2019-ANNHU.xlsx` and `CO-EST2025-HU.xlsx`, kept next to them); the CSVs are the same sheets saved as CSV. https://www2.census.gov/programs-surveys/popest/tables/
- raw_data/census/acs_2024/: housing units (B25001), median home value (B25077) and median gross rent (B25064) for every city and town (American Community Survey 5-year estimates, 2020 to 2024). https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/ (not saved in git because of their size; `match_places_to_cdbg_recipients.ipynb` downloads them if missing)
- raw_data/census/bps_place/: homes permitted in each city and town each year, 2016 to 2025 (Building Permits Survey, the same files Assignment 1 used). https://www2.census.gov/econ/bps/Place/ (not saved in git; `match_places_to_cdbg_recipients.ipynb` downloads them if missing)
- raw_data/census/2024_Gaz_place_national.zip and 2024_Gaz_cousubs_national.zip: each city's and town's center point (Census Gazetteer, 2024). https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/ (not saved in git; downloaded if missing)

**HUD**
- raw_data/hud/cdbg_grantee_areas_2024*.geojson: every city and urban county that gets Community Development Block Grant money directly, with its boundary, fiscal year 2024. https://catalog.data.gov/dataset/community-development-block-grant-cdbg-grantee-areas (not saved in git because of its size; `match_places_to_cdbg_recipients.ipynb` downloads it if missing, as one file per 250 areas)

**Assignment 1**
- raw_data/assignment_1/places_permits_2016_2025.csv: a copy of Assignment 1's `analysis/wharton_permits_matched_2021_2025.csv` (made by its `01_match_2021_2025.ipynb`), used to rebuild Assignment 1's Build Now results as a starting point. Every Census Building Permits Survey place with 3+ years of 2021 to 2025 permits: average homes permitted per year in 2016 to 2020 and 2021 to 2025, and population estimates 2021 to 2025. It has no Wharton data despite its name.


Methodology

scrape_dr_horton.ipynb, scrape_lennar.ipynb, scrape_toll_brothers.ipynb collect every home each builder has for sale, in every state.
- D.R. Horton: reads the JSON feed behind the website's map for each state, then every community page with homes for sale. Checks its count against each page's "N homes for sale" line.
- Lennar: reads the site's sitemap to find every community page, then the home site data on each page, including each home site's coordinates. Pages Lennar refuses are tried again one at a time; if more than 2% still fail, nothing is saved.
- Toll Brothers: reads each state's quick move-in page in the machine-readable Markdown version Toll Brothers publishes.
- All three check `robots.txt` first and wait between requests.

match_builders_to_counties.ipynb puts every home in its county and metro area.
- D.R. Horton: placed inside Census county boundaries by its coordinates.
- Lennar: placed by the coordinates on Lennar's website (about 79% of homes; most of the rest are listed on Lennar's promotion pages, which have no coordinates). Homes without them get coordinates from the saved Census Geocoder answers (`raw_data/census/lennar_geocoded.csv`), then are filled from other homes in the same community, then from the town name. Each home's city and community come from its link, spelled the way Lennar spells them on its other listings.
- Toll Brothers: matched by the county name it lists.
- Metro area: from each county, using the Census September 2018 list.

build_county_table.ipynb makes one row per county (and per metro area) with everything the analysis notebooks share: population and growth, Census region and division, metro area, each builder's homes, construction-worker earnings (ACS), Realtor.com's figures for existing homes in the latest month and the same month in 2019, housing units and building permits.

match_homes_to_existing_home_prices.ipynb gives every builder home its county's Realtor.com figures for existing homes for sale (latest month) and its county's region and division.

match_places_to_cdbg_recipients.ipynb builds the list of cities and urban counties that get CDBG money directly (HUD, fiscal year 2024) and gives each one its homes permitted in 2016 to 2020 and 2021 to 2025, housing units, median home value and median gross rent, and its D.R. Horton and Lennar homes for sale (placed inside HUD's boundaries by their coordinates), for the Build Now test.

match_homes_across_weeks.ipynb stacks every weekly scrape in the `archive/` folders, gives each home its county, pairs each home with itself in the next scrape, and adds its county's Realtor.com price per square foot for the month of that scrape, the month after and a year before.

How many homes matched:

| | D.R. Horton | Lennar | Toll Brothers |
|---|---|---|---|
| Homes | 13,500 | 10,402 | 1,890 |
| In a county | 100% | 99.6% | 98.8% |
| In a metro area | 98.9% | 99.0% | 98.8% |

(Lennar as of the 12/8/26 scrape. Earlier Lennar scrapes missed about two-thirds of its communities because pages the site refused were counted as having no homes.)

The analysis notebooks (in `notebooks/analysis/`):
- compare_existing_home_prices.ipynb: each builder home's asking price per square foot against existing homes for sale in the same county (Realtor.com, latest month), overall, by region and division, and the counties where the most new homes are cheaper.
- builders_and_construction_pay.ipynb: whether the builders have more homes where construction workers earn less (ACS earnings), with regressions across metro areas and counties.
- test_builder_concentration_and_market_looseness.ipynb: whether new homes are cheaper where the builders are a bigger part of the market, whether resale markets are looser there, and whether counties that built more saw their resale market loosen from 2019 to 2026.
- test_build_now_risk_and_builders.ipynb: reruns Assignment 1's Build Now analysis (Sec. 213 of the ROAD to Housing Act) for every city and urban county on HUD's list of direct CDBG recipients, with the 4% rule and the low-cost exemption added, then compares the share at risk of losing CDBG money with and without D.R. Horton or Lennar homes for sale inside their boundaries, region by region.
- track_builder_prices_over_time.ipynb: follows the same homes from one weekly scrape to the next: price cuts and rises, homes leaving and joining the listings, by builder and county, and whether existing-home prices fall in the month after builders cut. Its summary is printed by the code, so it stays current.


The news app (`built-to-sell/`, a SvelteKit site) reads data written by `notebooks/app/export_news_app_data.ipynb`. See `built-to-sell/README.md`.

Outputs

From the matching notebooks:
- output/builders_matched.csv: one row per home, all three builders, with county, metro area and how each home was matched (`county_method`). From `match_builders_to_counties.ipynb`.
- output/top5_counties_by_builder.csv: the five counties with the most homes for sale for each builder. From `match_builders_to_counties.ipynb`.
- output/counties_matched.csv, metros_matched.csv, acs_earnings_us_and_regions.csv, states_matched.csv: one row per county, one row per metro area, U.S. and region earnings, and one row per state (builder homes per 100,000 residents and construction workers' median pay, for the app's state map). From `build_county_table.ipynb`.
- output/builders_vs_existing_prices.csv: one row per home with its county's existing-home figures. From `match_homes_to_existing_home_prices.ipynb`.
- output/builder_homes_by_week.csv, builder_price_changes_by_home.csv, builder_listing_turnover.csv: every home in every scrape; every home in two back-to-back scrapes with both prices; and homes leaving and joining. From `match_homes_across_weeks.ipynb`.
- output/cdbg_recipients_matched.csv: one row per city and urban county that gets CDBG money directly, with its permits, Census figures and D.R. Horton and Lennar homes. From `match_places_to_cdbg_recipients.ipynb`.

From the analysis notebooks:
- output/builders_vs_existing_by_county.csv, top10_cheaper_counties_by_builder.csv: from `compare_existing_home_prices.ipynb`.
- output/builder_top_metros_construction_pay.csv: from `builders_and_construction_pay.ipynb`.
- output/county_builder_concentration_and_market.csv, builder_county_prices_and_concentration.csv, county_permits_and_resale_change.csv: from `test_builder_concentration_and_market_looseness.ipynb`.
- output/build_now_places_and_builders.csv: one row per city and urban county that gets CDBG money directly, with its Build Now score, exemptions, at-risk status and D.R. Horton and Lennar homes. From `test_build_now_risk_and_builders.ipynb`.
- output/builder_price_changes_by_county.csv, builder_price_changes_summary.csv: from `track_builder_prices_over_time.ipynb` (empty until a builder has two scrapes).

Each weekly run also saves a compressed copy of every output table in `output/archive/<date>/` (about 3 MB a week), so past weeks can be compared. The week-to-week tables are left out, because they're rebuilt from every scrape each time.


Known problems

- **Lennar "Promo" rows.** Homes Lennar lists on its promotion pages have "Promo" as their city and community. `match_builders_to_counties.ipynb` takes the real ones from the `url` column. Where a link only appears on promotion pages, the city and community are written in lowercase, as they are in the link.
- **Lennar Oklahoma homes labeled Arkansas.** Lennar files some Tulsa-area towns (Broken Arrow, Bixby, Coweta) under its Little Rock, Arkansas market, so their `state` column says Arkansas.
- **Snapshot in time.** Each scrape shows the homes for sale on the day it ran. All three builders' data is refreshed weekly (below), so the numbers change from run to run; `track_builder_prices_over_time.ipynb` uses the weekly copies to follow prices over time.
- **Asking prices.** Both the builder and Realtor.com prices are asking prices, not sale prices, and builder prices leave out incentives such as mortgage rate buydowns.


Weekly update

Every Monday at 8:00 a.m. the Mac runs `automation/run_weekly_update.sh`, which:
1. runs the three scrapers at the same time (if one fails, the others still finish and that builder's previous file is used);
2. runs the five matching notebooks in order (if one fails, the run stops here so nothing is built from stale tables);
3. runs the five analysis notebooks;
4. saves a dated, compressed copy of every output table in `output/archive/<date>/`;
5. runs `notebooks/app/export_news_app_data.ipynb`, which rewrites the news app's data files in `built-to-sell/static/data/` (the live site changes only after they're committed and pushed).

Each scraper saves a new CSV and a dated archive copy in its folder in `raw_data/`. The matching and analysis notebooks are saved with this week's tables, so they're up to date when opened. A typical run takes 1 to 2 hours, almost all of it scraping.

**The typed findings ("What this shows") do not update.** They were written on December 9, 2026, and say which scrapes and Realtor.com month they came from. Each analysis notebook prints the dates of the data it ran on in "Data used in this run," near the top; if those are later, re-read the tables before quoting the written numbers. `track_builder_prices_over_time.ipynb` prints its findings from the data, so it stays current.

Logs go to `automation/logs/` (not saved in git): one log per notebook, plus a `weekly_<date>.log` summary that lists what succeeded and what failed.

- automation/run_weekly_update.sh: the script.
- automation/com.emma.homebuilder-scrapers.weekly.plist: the macOS schedule.

To set up the schedule on a Mac:
```bash
chmod +x automation/run_weekly_update.sh
mkdir -p ~/Library/LaunchAgents
cp automation/com.emma.homebuilder-scrapers.weekly.plist ~/Library/LaunchAgents/
launchctl unload ~/Library/LaunchAgents/com.emma.homebuilder-scrapers.weekly.plist 2>/dev/null || true
launchctl load ~/Library/LaunchAgents/com.emma.homebuilder-scrapers.weekly.plist
```
To run it once right away: `launchctl start com.emma.homebuilder-scrapers.weekly`

The Mac must be logged in for the schedule to run. If it is asleep at 8:00 a.m., the run happens when it wakes. If it is shut down, that week's run is skipped.


Running the analysis yourself

You'll need Python 3 and the libraries in `requirements.txt`:
```bash
pip install -r requirements.txt
```
Run the notebooks in order: the three `scrape_*` notebooks (the D.R. Horton one takes about 40 minutes), then the five matching notebooks in this order: `match_builders_to_counties.ipynb`, `build_county_table.ipynb`, `match_homes_to_existing_home_prices.ipynb`, `match_homes_across_weeks.ipynb`, `match_places_to_cdbg_recipients.ipynb`. The five analysis notebooks (`compare_existing_home_prices.ipynb`, `builders_and_construction_pay.ipynb`, `test_builder_concentration_and_market_looseness.ipynb`, `test_build_now_risk_and_builders.ipynb` and `track_builder_prices_over_time.ipynb`) can then run in any order. Run `notebooks/app/export_news_app_data.ipynb` last to refresh the news app.

**How the code is written.** The matching, analysis and app notebooks use only the methods taught in the CUNY Advanced Data Journalism course (https://github.com/laylayounes/cuny-advanced-data-journalism-fall-2026) and used in Assignment 1, plus geopandas' spatial join (`gpd.sjoin`) to put points inside boundaries. Regressions are straight-line models written with `statsmodels` formulas, with each model's full results printed by `.summary()`. The app notebook adds two things the course didn't cover, because the app needs files the course never made: `json.dumps` to write JSON, and geopandas' `simplify`, `set_precision`, `bounds` and `to_json` to shrink and save the map outlines. The scrapers are written their own way.
