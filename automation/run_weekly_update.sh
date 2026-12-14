#!/bin/zsh
# The weekly update, scheduled for every Monday at 8:00 a.m. by com.emma.homebuilder-scrapers.weekly.plist.
#   1. Runs the three homebuilder scrapers (D.R. Horton, Lennar, Toll Brothers) at the same time.
#      Each saves its latest CSV and a dated archive copy in raw_data/<builder>/.
#   2. Runs the five matching notebooks, in order (each needs the ones before).
#   3. Runs the five analysis notebooks.
#   4. Saves a dated, compressed copy of every output/*.csv in output/archive/<date>/.
#   5. Runs the export notebook, which rewrites the news app's data files in built-to-sell/static/data/.
#      The app's live site only changes once those files are committed and pushed.
# Matching and analysis notebooks are run in place, so they show this week's tables when opened.
# Their typed "What this shows" text does not change; each notebook prints the dates of the data it used.

ROOT="/Users/emmamurphy/dataProjects/Advanced/Assignment_2_Advanced_Data"  # the project folder
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"  # the scheduler starts with a bare PATH; geopandas' pyproj finds its map-projection files through Homebrew's `proj`
JUPYTER="$ROOT/.venv/bin/jupyter"  # Jupyter from the project's environment
LOG_DIR="$ROOT/automation/logs"  # where logs and scraper run copies go (not saved in git)
TS="$(date +%Y-%m-%d_%H-%M-%S)"  # time stamp for this run's file names
DATE="$(date +%Y%m%d)"  # today's date for the output archive folder, e.g. 20261214
SUMMARY="$LOG_DIR/weekly_$TS.log"  # one short log saying what succeeded and what failed

mkdir -p "$LOG_DIR"  # create the log folder if it doesn't exist
cd "$ROOT" || exit 1  # run from the project folder
echo "Weekly update started at $(date)" >> "$SUMMARY"  # note the start

run_scraper() {  # run one scraper notebook; $1 = its name, e.g. scrape_lennar
  local name="$1"  # the notebook's name
  local log="$LOG_DIR/${name}_$TS.log"  # its log file
  echo "Started $name at $(date)" >> "$log"  # note the start
  # Run every cell. The notebook itself is left unchanged; a copy with this run's output is saved next to the log.
  if "$JUPYTER" nbconvert --to notebook --execute "$ROOT/notebooks/scrapers/$name.ipynb" \
       --ExecutePreprocessor.timeout=-1 \
       --output-dir "$LOG_DIR" --output "${name}_$TS.ipynb" >> "$log" 2>&1; then  # no time limit; output goes to the log
    echo "Finished $name at $(date)" >> "$log"  # note success
    echo "OK      $name" >> "$SUMMARY"  # and in the summary
  else
    echo "FAILED $name at $(date); see ${name}_$TS.ipynb for the error" >> "$log"  # note failure (the other scrapers still run)
    echo "FAILED  $name (see ${name}_$TS.log); last week's file is used for this builder" >> "$SUMMARY"  # and in the summary
  fi
}

run_in_place() {  # run a matching or analysis notebook and save it with its new output; $1 = folder, $2 = name
  local name="$2"  # the notebook's name
  local log="$LOG_DIR/${name}_$TS.log"  # its log file
  # If a cell fails, nbconvert stops and the notebook file is left as it was.
  if "$JUPYTER" nbconvert --to notebook --execute --inplace "$ROOT/notebooks/$1/$name.ipynb" \
       --ExecutePreprocessor.timeout=-1 >> "$log" 2>&1; then  # no time limit; output goes to the log
    echo "OK      $name" >> "$SUMMARY"  # note success
    return 0  # success
  else
    echo "FAILED  $name (see ${name}_$TS.log)" >> "$SUMMARY"  # note failure
    return 1  # failure
  fi
}

# 1. Scrapers. The three sites are separate, so they run at the same time; each one waits between its own requests.
run_scraper scrape_dr_horton &  # D.R. Horton (about 40 minutes)
run_scraper scrape_lennar &  # Lennar (about 20 minutes to 1.5 hours, depending on how many pages it has to retry)
run_scraper scrape_toll_brothers &  # Toll Brothers (about 10 minutes)
wait  # wait for all three to finish

# 2. Matching, in order. If one fails, the rest would use stale tables, so stop here.
MATCHED=1  # 1 while every matching notebook has worked
for nb in match_builders_to_counties build_county_table match_homes_to_existing_home_prices match_homes_across_weeks \
          match_places_to_cdbg_recipients; do  # in run order
  run_in_place matching "$nb" || { MATCHED=0; break; }  # stop at the first failure
done

if [[ $MATCHED == 1 ]]; then  # matching worked
  # 3. Analysis. Each notebook is independent, so one failing doesn't stop the others.
  for nb in compare_existing_home_prices builders_and_construction_pay \
            test_builder_concentration_and_market_looseness track_builder_prices_over_time \
            test_build_now_risk_and_builders; do  # every analysis notebook
    run_in_place analysis "$nb"  # run it
  done

  # 4. Save a dated, compressed copy of every output table.
  mkdir -p "$ROOT/output/archive/$DATE"  # e.g. output/archive/20261214/
  for f in "$ROOT"/output/*.csv; do  # each output table
    [[ "$(basename "$f")" == builder_homes_by_week.csv || "$(basename "$f")" == builder_price_changes_* \
       || "$(basename "$f")" == builder_listing_turnover.csv ]] && continue  # skip tables rebuilt from every scrape each week (copies would only repeat them)
    gzip -c "$f" > "$ROOT/output/archive/$DATE/$(basename "$f").gz"  # compressed copy
  done
  echo "Saved output copies to output/archive/$DATE" >> "$SUMMARY"  # note it

  # 5. Refresh the news app's data files.
  run_in_place app export_news_app_data  # writes built-to-sell/static/data/
else
  echo "SKIPPED analysis, output archive and app export because a matching notebook failed" >> "$SUMMARY"  # say why nothing else ran
fi

echo "Weekly update finished at $(date)" >> "$SUMMARY"  # one line marking the end of the run
