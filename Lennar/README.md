# Lennar Weekly Scraper (All States)

This scraper exports Lennar city/community URLs across all states using Lennar's public sitemap.

## Files
- `Notebooks/lennar_scraper.py` — main scraper
- `Data/lennar_listings_all_states.csv` — latest output
- `Data/Archive/` — dated weekly snapshots
- `automation/run_lennar_weekly.sh` — weekly run script
- `automation/com.emma.lennar.weekly.plist` — macOS scheduler config

## Run once
```bash
python3 Notebooks/lennar_scraper.py --out Data/lennar_listings_all_states.csv --archive-dir Data/Archive
```

## Schedule weekly on macOS (launchd)
1. Make runner executable:
```bash
chmod +x automation/run_lennar_weekly.sh
```
2. Copy plist into LaunchAgents:
```bash
mkdir -p ~/Library/LaunchAgents
cp automation/com.emma.lennar.weekly.plist ~/Library/LaunchAgents/
```
3. Load schedule:
```bash
launchctl unload ~/Library/LaunchAgents/com.emma.lennar.weekly.plist 2>/dev/null || true
launchctl load ~/Library/LaunchAgents/com.emma.lennar.weekly.plist
```
4. (Optional) run immediately once:
```bash
launchctl start com.emma.lennar.weekly
```

Default schedule: every Monday at 8:00 AM local time.
