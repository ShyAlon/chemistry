#!/bin/bash
# Double-click on a Mac: writes one small file per course (file names and fingerprints only)
# to a folder on your Desktop. Send those files back; nothing else leaves this Mac.
cd "$(dirname "$0")/../.." || exit 1
CFG="$HOME/.config/chem-library"; mkdir -p "$CFG"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v node >/dev/null; then echo "Node is missing. Install it with: brew install node"; read -n1 -p "Press any key"; exit 1; fi
ROOT=""; [ -f "$CFG/root" ] && ROOT="$(cat "$CFG/root")"
if [ ! -d "$ROOT" ]; then
  ROOT="$(osascript -e 'POSIX path of (choose folder with prompt "Choose the folder that holds your course folders")' 2>/dev/null)"
  [ -d "$ROOT" ] || { echo "No folder chosen."; read -n1 -p "Press any key"; exit 1; }
  printf '%s' "$ROOT" > "$CFG/root"
fi
OUT="$HOME/Desktop/chem-fingerprints"
node scripts/library/run-all.mjs hashes "$ROOT" --out "$OUT" --allow-unassigned
STATUS=$?
echo
[ $STATUS -eq 0 ] && open "$OUT"
read -n1 -p "Done. Press any key to close."
