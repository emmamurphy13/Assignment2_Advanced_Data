Analysis of national homebuilders' homes for sale — 12/2026

This repository contains data, analytic code, and findings that support portions of the capstone project of Emma Ferrara.

Data

This analysis scrapes homes for sale from three of the largest U.S. homebuilders (D.R. Horton, Lennar and Toll Brothers) and Realtor.com data on existing homes for sale. It also usea Census data and HUD's list of Community Development Block Grant recipients, matched by county and city.

The spreadsheets come from the following sources:

**Homebuilder websites** (scraped by the notebooks in `notebooks/scrapers/`)
- raw_data/dr_horton/dr_horton_available_homes_all_states.csv: every available home on drhorton.com, with coordinates.
- raw_data/dr_horton/dr_horton_communities_all_states.csv: every D.R. Horton community.
- raw_data/lennar/lennar_available_listings_all_states.csv: every home site for sale on lennar.com, with street addresses and map coordinates.
- raw_data/toll_brothers/toll_brothers_available_listings_all_states.csv: every home on tollbrothers.com, with the county.
- Each folder has an `archive/` folder with a dated copy of every run.

**Realtor.com** Real Estate Data Library, "Inventory: Monthly, Core Metrics, County" (https://www.realtor.com/research/data/)
- raw_data/realtor/RDC_Inventory_Core_Metrics_County_History.csv: Raw data of existing homes for sale in every county. Downloads a fresh copy every run, so the newest month is always used.
- raw_data/realtor/realtor_county_core_metrics_<YYYYMM>.csv: saves thed ata from the old notebooks.

**U.S. Census Bureau**
- raw_data/census/cb_2023_us_county_500k.zip: county boundaries, 2023. https://www2.census.gov/geo/tiger/GENZ2023/shp/ (not saved in git because of its size; `match_builders_to_counties.ipynb` downloads it if missing)
- raw_data/census/cb_2023_us_state_500k.zip: state boundaries, 2023, for the state borders on the news app's map. Same source (downloaded by hand).
- raw_data/census/national_place_by_county2020.txt: every town's name and county. https://www2.census.gov/geo/docs/reference/codes2020/national_place_by_county2020.txt
- raw_data/census/cbsa_county_delineation_sep2018.csv: which metro area each county belongs to (September 2018). https://www2.census.gov/programs-surveys/metro-micro/geographies/reference-files/2018/delineation-files/list1_Sep_2018.xls
- raw_data/census/lennar_geocoded.csv: Lennar addresses turned into coordinates by the Census Geocoder (https://geocoding.geo.census.gov/) in an earlier version of this project. `match_builders_to_counties.ipynb` reads these saved answers for homes without coordinates; it no longer sends new addresses to the Geocoder.
- raw_data/census/sub-est2025.csv: county population, 2020 to 2025. https://www2.census.gov/programs-surveys/popest/datasets/
- raw_data/census/acs5_2024_b24021_earnings_by_occupation.csv: median earnings of construction workers. https://www.census.gov/programs-surveys/acs
- raw_data/census/bps_county/co2016a.txt to co2025a.txt: homes permitted in each county each year, 2016 to 2025 (Building Permits Survey). https://www2.census.gov/econ/bps/County/
- raw_data/census/CO-EST2019-ANNHU.csv and CO-EST2025-HU.csv: housing units in each county, 2010 to 2019 and 2020 to 2025 (Census estimates).
https://www2.census.gov/programs-surveys/popest/tables/
- raw_data/census/acs_2024/: housing units, median home value and median gross rent for every city and town.
https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/
- raw_data/census/bps_place/: homes permitted in each city and town each year, 2016 to 2025 (Building Permits Survey, the same files Assignment 1 used). https://www2.census.gov/econ/bps/Place/ (not saved in git; `match_places_to_cdbg_recipients.ipynb` downloads them if missing)
- raw_data/census/2024_Gaz_place_national.zip and 2024_Gaz_cousubs_national.zip: each city's and town's center point (Census Gazetteer, 2024). https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/ (not saved in git; downloaded if missing)

**HUD**
- raw_data/hud/cdbg_grantee_areas_2024*.geojson: every city and urban county that gets Community Development Block Grant money directly, with its boundary, fiscal year 2024. https://catalog.data.gov/dataset/community-development-block-grant-cdbg-grantee-areas (not saved in git because of its size; `match_places_to_cdbg_recipients.ipynb` downloads it if missing, as one file per 250 areas)

**Assignment 1**
- raw_data/assignment_1/places_permits_2016_2025.csv: a copy of Assignment 1's `analysis/wharton_permits_matched_2021_2025.csv` (made by its `01_match_2021_2025.ipynb`), used to rebuild Assignment 1's Build Now results as a starting point. Every Census Building Permits Survey place with 3+ years of 2021 to 2025 permits: average homes permitted per year in 2016 to 2020 and 2021 to 2025, and population estimates 2021 to 2025. It has no Wharton data despite its name.


Methodology

**Part 1: Scrape the builders**

scrape_dr_horton.ipynb, scrape_lennar.ipynb and scrape_toll_brothers.ipynb collect every home each builder has for sale, in every state.
- D.R. Horton: reads the JSON feed behind the website's map for each state, then every community page with homes for sale. Checks its count against each page's "N homes for sale" line.
- Lennar: reads the site's sitemap to find every community page, then the home site data on each page, including each home site's coordinates. Pages Lennar refuses are tried again one at a time; if more than 2% still fail, nothing is saved.
- Toll Brothers: reads each state's quick move-in page in the machine-readable Markdown version Toll Brothers publishes.
- All three check `robots.txt` first and wait between requests.

**Part 2: Match the data sets**

match_builders_to_counties.ipynb puts every home in its county and metro area.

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

**Part 3: Compare new homes with existing homes**

compare_existing_home_prices.ipynb compares each builder home's asking price per square foot with existing homes for sale in the same county (Realtor.com, latest month), overall, by region and division, and finds the counties where the most new homes are cheaper.

**Part 4: Construction workers' pay**

builders_and_construction_pay.ipynb tests whether the builders have more homes where construction workers earn less (ACS earnings), with regressions across metro areas and counties.

**Part 5: The Build Now Act**

test_build_now_risk_and_builders.ipynb runs Assignment an analysis of Build Now (Sec. 213 of the ROAD to Housing Act). It looks at every city and urban county on HUD's list of direct CDBG recipients to see what counties could lose money and compare them with the activity of D.R. Horton and Lennar homes in the region region.

**Part 6: Prices over time**

track_builder_prices_over_time.ipynb examines whether existing-home prices fall in the month after builders cut. Its summary is printed by the code, so it stays current.

**Part 7: The news app**

The news app (`built-to-sell/`, a SvelteKit site) reads data written by `notebooks/app/export_news_app_data.ipynb`. See `built-to-sell/README.md`.


Outputs

The matching notebooks output these spreadsheets:
- output/builders_matched.csv: one row per home, all three builders, with county, metro area and how each home was matched (`county_method`). From `match_builders_to_counties.ipynb`.
- output/top5_counties_by_builder.csv: the five counties with the most homes for sale for each builder. From `match_builders_to_counties.ipynb`.
- output/counties_matched.csv, metros_matched.csv, acs_earnings_us_and_regions.csv, states_matched.csv: one row per county, one row per metro area, U.S. and region earnings, and one row per state (builder homes per 100,000 residents and construction workers' median pay, for the app's state map). From `build_county_table.ipynb`.
- output/builders_vs_existing_prices.csv: one row per home with its county's existing-home figures. From `match_homes_to_existing_home_prices.ipynb`.
- output/builder_homes_by_week.csv, builder_price_changes_by_home.csv, builder_listing_turnover.csv: every home in every scrape; every home in two back-to-back scrapes with both prices; and homes leaving and joining. From `match_homes_across_weeks.ipynb`.
- output/cdbg_recipients_matched.csv: one row per city and urban county that gets CDBG money directly, with its permits, Census figures and D.R. Horton and Lennar homes. From `match_places_to_cdbg_recipients.ipynb`.

The analysis notebooks output these spreadsheets:
- output/builders_vs_existing_by_county.csv, top10_cheaper_counties_by_builder.csv: from `compare_existing_home_prices.ipynb`.
- output/builder_top_metros_construction_pay.csv: from `builders_and_construction_pay.ipynb`.
- output/build_now_places_and_builders.csv: one row per city and urban county that gets CDBG money directly, with its Build Now score, exemptions, at-risk status and D.R. Horton and Lennar homes. From `test_build_now_risk_and_builders.ipynb`.
- output/builder_price_changes_by_county.csv, builder_price_changes_summary.csv: from `track_builder_prices_over_time.ipynb` (empty until a builder has two scrapes).


Running the analysis yourself

You can run the analysis yourself. To do so, you'll need the following installed on your computer:

Python 3
The Python libraries specified in requirements.txt (pandas, geopandas, statsmodels, requests and beautifulsoup4):

Licensing

All code in this repository is available under the MIT License. The data file in the output/ directory is available under the Creative Commons Attribution 4.0 International (CC BY 4.0) license. All files in the data/ directory are released into the public domain.

Feedback / Questions?

Contact Emma Ferrara at emma.murphy13@journalism.cuny.edu.
