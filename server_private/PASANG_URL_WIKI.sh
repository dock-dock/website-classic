#!/usr/bin/env bash
set -euo pipefail

if [ "$(id -u)" -ne 0 ]; then
    echo "Jalankan: sudo bash /home/classic/PASANG_URL_WIKI.sh"
    exit 1
fi

python3 - <<'PY'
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
    run(['nginx', '-t'])
    if desired_config == before and desired_snippet == current_snippet:
        print('SUDAH AKTIF: aturan URL Wiki sudah sesuai.')
        return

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
    print('Folder website tetap /var/www/html. File website dan update_status.sh tidak dipindah.')
    print('Backup konfigurasi awal: ' + str(config_path) + '.before-wiki-url')
    print('Server game tidak direstart. Buka website lalu Ctrl + F5.')

try:
    configure(Path('/etc/nginx/sites-enabled/default'),
              Path('/etc/nginx/snippets/nexia-wiki-routes.conf'),
              subprocess.check_call)
except Exception as error:
    print('STOP: ' + str(error))
    sys.exit(1)
PY
