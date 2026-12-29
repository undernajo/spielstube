#!/bin/sh
# Erhöht die Asset-Version (?v=…) aller eigenen Skripte und Stylesheets in index.html,
# damit Browser nach einer Änderung keine alten Dateien aus dem Zwischenspeicher nehmen.
#   ./bump.sh       → nächste Nummer
#   ./bump.sh 20    → bestimmte Nummer setzen
# Die Symbole (img/…?v=…) haben eine eigene Nummer und bleiben unverändert.
set -e
cd "$(dirname "$0")"

# höchste Nummer aller eigenen Dateien: Einzelne können von Hand schon weiter sein als js/game.js
alt=$(perl -ne 'while (m{(?:src|href)="(?!img/)[^"]+\?v=(\d+)"}g) { $max = $1 if !defined $max || $1 > $max } END { print $max if defined $max }' index.html)
if [ -z "$alt" ]; then echo "Keine Versionsnummern in index.html gefunden." >&2; exit 1; fi

neu=${1:-$((alt + 1))}
case "$neu" in ''|*[!0-9]*) echo "Version muss eine Zahl sein: $neu" >&2; exit 1 ;; esac

# alle Einträge außer denen unter img/, egal welche Nummer sie gerade haben
perl -pi -e "s{((?:src|href)=\"(?!img/)[^\"]+\\?v=)\\d+\"}{\${1}$neu\"}g" index.html

anzahl=$(grep -cE "(src|href)=\"[^\"]+\?v=$neu\"" index.html)
echo "Asset-Version $alt → $neu ($anzahl Dateien in index.html)"
