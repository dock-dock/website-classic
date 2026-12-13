#!/bin/bash
ONLINE=$(mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se 'SELECT COUNT(*) FROM `Character` WHERE ChaOnline = 1' 2>/dev/null)
ACCOUNTS=$(mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se 'SELECT COUNT(*) FROM `Character`' 2>/dev/null)

# Fungsi pembantu untuk mengambil data ranking per job (Hall of Power)
get_ranks() {
    local class_id=$1
    if [ "$class_id" -eq 0 ]; then
        mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se "SELECT CONCAT('{\"name\":\"', c.ChaName, '\",\"level\":', c.ChaLevel, ',\"power\":', (c.ChaBaseVita + (c.ChaBaseMana * 2)), ',\"mark\":', c.ChaMark, ',\"path_name\":\"', COALESCE(p.PthMark0, ''), '\",\"pth_type\":', COALESCE(p.PthType, 0), ',\"born\":\"', COALESCE(l_born.LegDescription, ''), '\",\"rank_name\":\"', COALESCE(CASE c.ChaMark WHEN 1 THEN p.PthMark1 WHEN 2 THEN p.PthMark2 WHEN 3 THEN p.PthMark3 ELSE '' END, ''), '\"}') FROM \`Character\` c LEFT JOIN \`Paths\` p ON c.\`ChaPthId\` = p.\`PthId\` LEFT JOIN \`Legends\` l_born ON c.\`ChaId\` = l_born.\`LegChaId\` AND l_born.\`LegIdentifier\` = 'born' WHERE c.\`ChaGMLevel\` = 0 ORDER BY COALESCE(c.\`ChaMark\`, 0) DESC, (c.\`ChaBaseVita\` + (c.\`ChaBaseMana\` * 2)) DESC, c.\`ChaName\` ASC LIMIT 10" 2>/dev/null | paste -sd, -
    else
        mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se "SELECT CONCAT('{\"name\":\"', c.ChaName, '\",\"level\":', c.ChaLevel, ',\"power\":', (c.ChaBaseVita + (c.ChaBaseMana * 2)), ',\"mark\":', c.ChaMark, ',\"path_name\":\"', COALESCE(p.PthMark0, ''), '\",\"pth_type\":', COALESCE(p.PthType, 0), ',\"born\":\"', COALESCE(l_born.LegDescription, ''), '\",\"rank_name\":\"', COALESCE(CASE c.ChaMark WHEN 1 THEN p.PthMark1 WHEN 2 THEN p.PthMark2 WHEN 3 THEN p.PthMark3 ELSE '' END, ''), '\"}') FROM \`Character\` c LEFT JOIN \`Paths\` p ON c.\`ChaPthId\` = p.\`PthId\` LEFT JOIN \`Legends\` l_born ON c.\`ChaId\` = l_born.\`LegChaId\` AND l_born.\`LegIdentifier\` = 'born' WHERE c.\`ChaGMLevel\` = 0 AND (c.\`ChaPthId\` = $class_id OR c.\`ChaPthId\` IN (SELECT \`PthId\` FROM \`Paths\` WHERE \`PthType\` = $class_id)) ORDER BY COALESCE(c.\`ChaMark\`, 0) DESC, (c.\`ChaBaseVita\` + (c.\`ChaBaseMana\` * 2)) DESC, c.\`ChaName\` ASC LIMIT 10" 2>/dev/null | paste -sd, -
    fi
}

GLOBAL_RANKS=$(get_ranks 0)
WARRIOR_RANKS=$(get_ranks 1)
ROGUE_RANKS=$(get_ranks 2)
MAGE_RANKS=$(get_ranks 3)
POET_RANKS=$(get_ranks 4)
FORTUNE_RANKS=$(mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se "SELECT CONCAT('{\"name\":\"', c.ChaName, '\",\"level\":', c.ChaLevel, ',\"gold\":', (c.ChaGold + c.ChaBankGold), ',\"born\":\"', COALESCE(l_born.LegDescription, ''), '\"}') FROM \`Character\` c LEFT JOIN \`Legends\` l_born ON c.\`ChaId\` = l_born.\`LegChaId\` AND l_born.\`LegIdentifier\` = 'born' WHERE c.\`ChaGMLevel\` = 0 AND (c.\`ChaGold\` + c.\`ChaBankGold\`) > 0 ORDER BY (c.\`ChaGold\` + c.\`ChaBankGold\`) DESC, c.\`ChaName\` ASC LIMIT 10" 2>/dev/null | paste -sd, -)

# Ambil data Waktu Game & Musim (Time Table)
TIME_INFO=$(mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -se 'SELECT CONCAT("{\"hour\":", TimHour, ",\"day\":", TimDay, ",\"season\":", TimSeason, ",\"year\":", TimYear, "}") FROM Time' 2>/dev/null)

# Set ke default jika kosong
if [ -z "$ONLINE" ]; then ONLINE=0; fi
if [ -z "$ACCOUNTS" ]; then ACCOUNTS=0; fi
if [ -z "$FORTUNE_RANKS" ]; then FORTUNE_RANKS=""; fi
if [ -z "$TIME_INFO" ]; then TIME_INFO="{\"hour\":0,\"day\":1,\"season\":3,\"year\":1}"; fi

# Satukan semua dalam status.json
echo "{\"online\": $ONLINE, \"accounts\": $ACCOUNTS, \"server_time\": $TIME_INFO, \"rankings\": [$GLOBAL_RANKS], \"ranks_warrior\": [$WARRIOR_RANKS], \"ranks_rogue\": [$ROGUE_RANKS], \"ranks_mage\": [$MAGE_RANKS], \"ranks_poet\": [$POET_RANKS], \"fortune\": [$FORTUNE_RANKS]}" > /var/www/html/status.json


# --- GENERASI DATABASE ITEM WIKI (items_db.json) ---
mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -e "SELECT i.ItmIdentifier, i.ItmDescription, i.ItmType, COALESCE(p.PthType, i.ItmPthId) AS BasePathType, i.ItmIcon, i.ItmIconColor FROM Items i LEFT JOIN Paths p ON i.ItmPthId = p.PthId WHERE i.ItmIdentifier IS NOT NULL AND i.ItmIdentifier != ''" 2>/dev/null > /tmp/items_db.tsv

python3 -c "
import json
try:
    db = {}
    with open('/tmp/items_db.tsv', 'r') as f:
        lines = f.readlines()
    if len(lines) > 1:
        for line in lines[1:]:
            cols = line.strip('\n').split('\t')
            if len(cols) < 4: continue
            ident = cols[0]
            desc = cols[1]
            itype = int(cols[2]) if cols[2].isdigit() else 18
            ijob = int(cols[3]) if cols[3].isdigit() else 0
            iicon = int(cols[4]) if len(cols) > 4 and cols[4].isdigit() else 0
            icolor = int(cols[5]) if len(cols) > 5 and cols[5].isdigit() else 0
            db[ident] = {'name': desc, 'type': itype, 'job': ijob, 'icon': iicon, 'color': icolor}
    with open('/var/www/html/items_db.json', 'w') as f:
        json.dump(db, f, indent=4)
except Exception as e:
    with open('/tmp/items_db_error.log', 'w') as errf:
        errf.write(str(e))
"


# --- GENERASI RESEP KREASI WIKI (creations.json) ---
mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -e "SELECT item_created, success_rate, item1, amount1, item2, amount2, item3, amount3, item4, amount4, item5, amount5, item6, amount6, item7, amount7, item8, amount8, item9, amount9 FROM Createdb" 2>/dev/null > /tmp/creations.tsv

python3 -c "
import json
try:
    rows = []
    with open('/tmp/creations.tsv', 'r') as f:
        lines = f.readlines()
    if len(lines) > 1:
        for line in lines[1:]:
            cols = line.strip('\n').split('\t')
            if len(cols) < 20: continue
            res = cols[0]
            if not res or res == '0' or res == '': continue
            rate = int(cols[1]) if cols[1].isdigit() else 0
            
            ing = []
            for i in range(1, 10):
                item_col = cols[2*i]
                amount_col = cols[2*i + 1]
                if item_col and item_col != '0' and item_col != '' and amount_col.isdigit() and int(amount_col) > 0:
                    ing.append({'item': item_col, 'amount': int(amount_col)})
            rows.append({'result': res, 'rate': rate, 'ingredients': ing})
    with open('/var/www/html/creations.json', 'w') as f:
        json.dump(rows, f, indent=4)
except Exception as e:
    with open('/tmp/creations_error.log', 'w') as errf:
        errf.write(str(e))
"

# --- GENERASI DATABASE MONSTER WIKI (mobs_db.json: Look & LookColor) ---
mysql --defaults-extra-file=/home/classic/.my.cnf -D classicDB -e "SELECT MobIdentifier, MobDescription, MobLook, MobLookColor FROM Mobs WHERE MobIdentifier IS NOT NULL AND MobIdentifier != ''" 2>/dev/null > /tmp/mobs_db.tsv

python3 -c "
import json
try:
    db = {}
    with open('/tmp/mobs_db.tsv', 'r') as f:
        lines = f.readlines()
    if len(lines) > 1:
        for line in lines[1:]:
            cols = line.strip('\n').split('\t')
            if len(cols) < 4: continue
            ident = cols[0]
            desc = cols[1]
            look = int(cols[2]) if cols[2].isdigit() else 0
            color = int(cols[3]) if cols[3].isdigit() else 0
            db[ident.lower()] = {'name': desc, 'look': look, 'color': color}
    with open('/var/www/html/mobs_db.json', 'w') as f:
        json.dump(db, f, indent=4)
except Exception as e:
    with open('/tmp/mobs_db_error.log', 'w') as errf:
        errf.write(str(e))
"


# --- URL MENU WIKI: otomatis sekali saat aturan berubah ---
python3 - <<'PY_WIKI_URL'
from __future__ import print_function
from pathlib import Path
import os
import re
import shutil
import stat
import subprocess
import sys
import tempfile

ROUTES = '''# Nexia Classic Wiki - URL menu tanpa mengubah folder website.
rewrite ^/wiki/map/?$     /wiki/maps.html     last;
rewrite ^/wiki/skills/?$  /wiki/skills.html   last;
rewrite ^/wiki/item/?$    /wiki/index.html    last;
rewrite ^/wiki/monster/?$ /wiki/monsters.html last;
rewrite ^/wiki/kreasi/?$  /wiki/database.html last;
rewrite ^/wiki/guide/?$   /wiki/guide.html    last;
'''

def write_atomic(path, content):
    mode = stat.S_IMODE(path.stat().st_mode) if path.exists() else 0o644
    descriptor, temporary = tempfile.mkstemp(prefix='.wiki-url-', dir=str(path.parent))
    with os.fdopen(descriptor, 'wb') as stream:
        stream.write(content)
    os.chmod(temporary, mode)
    os.replace(temporary, str(path))

def configure(config_path, snippet_path, run):
    if not config_path.is_file() or not snippet_path.parent.is_dir():
        raise ValueError('File konfigurasi Nginx situs atau folder snippets tidak ditemukan.')
    config_path = config_path.resolve()
    before = config_path.read_bytes()
    current_snippet = snippet_path.read_bytes() if snippet_path.is_file() else None
    text = before.decode('utf-8')
    pattern = re.compile(r'(?m)^([ \t]*)root[ \t]+/var/www/html[ \t]*;[^\n]*$')
    roots = list(pattern.finditer(text))
    if len(roots) != 1:
        raise ValueError('Diharapkan satu root /var/www/html aktif pada konfigurasi situs ini.')
    include = 'include ' + str(snippet_path) + ';'
    present = re.compile(r'(?m)^[ \t]*' + re.escape(include) + r'[ \t]*(?:#.*)?$')
    if not present.search(text):
        root = roots[0]
        text = text[:root.end()] + '\n' + root.group(1) + include + text[root.end():]
    desired_config = text.encode('utf-8')
    desired_snippet = ROUTES.encode('utf-8')
    if desired_config == before and desired_snippet == current_snippet:
        return

    run(['nginx', '-t'])
    for path, previous in [(config_path, before), (snippet_path, current_snippet)]:
        backup = Path(str(path) + '.before-wiki-url')
        if previous is not None and not backup.exists():
            shutil.copy2(str(path), str(backup))
    try:
        write_atomic(snippet_path, desired_snippet)
        write_atomic(config_path, desired_config)
        run(['nginx', '-t'])
        run(['nginx', '-s', 'reload'])
    except Exception:
        write_atomic(config_path, before)
        if current_snippet is not None:
            write_atomic(snippet_path, current_snippet)
        # If the snippet was new it is left unused; no file is deleted.
        print('Konfigurasi sebelumnya dikembalikan karena pemeriksaan atau reload gagal.')
        raise

    print('AKTIF: /wiki/, /wiki/map, /wiki/skills, /wiki/item, /wiki/monster, /wiki/kreasi, /wiki/guide')
    print('Folder website tetap /var/www/html. File website tidak dipindah.')
    print('Backup konfigurasi awal: ' + str(config_path) + '.before-wiki-url')
    print('Server game tidak direstart. Buka website lalu Ctrl + F5.')

try:
    # Tidak perlu menyentuh Nginx sebelum halaman Guide diupload.
    if Path('/var/www/html/wiki/guide.html').is_file():
        if os.geteuid() != 0:
            raise PermissionError('Jalankan sudo bash /home/classic/update_status.sh untuk memperbarui URL Wiki.')
        configure(Path('/etc/nginx/sites-enabled/default'),
                  Path('/etc/nginx/snippets/nexia-wiki-routes.conf'),
                  subprocess.check_call)
except Exception as error:
    print('URL Wiki belum diperbarui: ' + str(error), file=sys.stderr)
    sys.exit(1)
PY_WIKI_URL
