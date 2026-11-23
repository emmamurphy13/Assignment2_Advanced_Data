#!/bin/zsh
set -euo pipefail

ROOT="/Users/emmamurphy/dataProjects/Advanced/Assignment_2_Advanced_Data/Lennar"
INVENTORY_SCRIPT="$ROOT/Notebooks/lennar_inventory_scraper.py"
ARCHIVE_DIR="$ROOT/Data/Archive"
LOG_DIR="$ROOT/Data/logs"

mkdir -p "$ARCHIVE_DIR" "$LOG_DIR"

TS="$(date +%Y-%m-%d_%H-%M-%S)"
LOG_FILE="$LOG_DIR/lennar_weekly_$TS.log"

/usr/bin/python3 "$INVENTORY_SCRIPT" \
  >> "$LOG_FILE" 2>&1

echo "Completed weekly Lennar scrape at $(date)" >> "$LOG_FILE"
