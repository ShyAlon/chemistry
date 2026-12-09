#!/bin/bash
# Double-click on a Mac: scans your course folders, checks the lessons against them and
# writes CSV reports to a new folder on your Desktop. Nothing is changed in the repo or in
# your course folders, and no file leaves this Mac.
cd "$(dirname "$0")/../.." || exit 1
CFG="$HOME/.config/chem-library"; mkdir -p "$CFG"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then echo "Node is missing. Install it with: brew install node"; read -n1 -p "Press any key"; exit 1; fi
if ! command -v pdftotext >/dev/null; then echo "pdftotext is missing. Install it with: brew install poppler"; read -n1 -p "Press any key"; exit 1; fi
ROOT=""; [ -f "$CFG/root" ] && ROOT="$(cat "$CFG/root")"
if [ ! -d "$ROOT" ]; then
  ROOT="$(osascript -e 'POSIX path of (choose folder with prompt "Choose the folder that holds your course folders")' 2>/dev/null)"
  [ -d "$ROOT" ] || { echo "No folder chosen."; read -n1 -p "Press any key"; exit 1; }
  printf '%s' "$ROOT" > "$CFG/root"
fi
OUT="$HOME/Desktop/chem-reports/$(date +%Y-%m-%d-%H%M)"
OCR=""; if command -v tesseract >/dev/null && tesseract --list-langs 2>/dev/null | grep -q heb; then OCR="--ocr"; else echo "(No Tesseract with Hebrew: image-only pages are listed but not read. brew install tesseract tesseract-lang)"; fi
echo "Folder: $ROOT"; echo
node scripts/library/run-all.mjs plan "$ROOT" --allow-unassigned
echo
node scripts/library/run-all.mjs check "$ROOT" --out "$OUT" --allow-unassigned $OCR
STATUS=$?
echo
echo "Course-referring wording in the lessons (report only, nothing is changed):"
node scripts/check-course-refs.mjs
echo
[ $STATUS -eq 0 ] && open "$OUT"
read -n1 -p "Done. Press any key to close."
