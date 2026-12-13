from pathlib import Path
from PIL import Image
import argparse
import base64
import csv
import hashlib
import io
import json
import math
import re

project = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description='Buat atlas thumbnail dari aset Wiki lokal dan tambahkan stat publik dari tabel Mobs.')
parser.add_argument('--sql', type=Path, required=True)
parser.add_argument('--lua',type=Path,help='rtklua/Accepted untuk variasi HP, EXP, dan portal Lua')
args = parser.parse_args()
data = json.loads((project/'data/mobs-public-base.json').read_text(encoding='utf-8'))
inputs = json.loads((project/'data/mob-image-inputs.json').read_text(encoding='utf-8'))
sql = args.sql.read_text(encoding='utf-8-sig')
start = sql.index('CREATE TABLE `Mobs`')
schema = sql[start:sql.index(';',start)]
columns = re.findall(r'^\s+`([^`]+)`',schema,re.M)
allowed = ['MobId','MobVita','MobMana','MobExperience','MobMinimumDamage','MobMaximumDamage','MobProtection','MobArmor']
stats = {}
public_keys = {row['key'] for row in data['mobs']}
for line in sql.splitlines():
    if not line.startswith('INSERT INTO `Mobs` VALUES ('):
        continue
    values = next(csv.reader([line.split('VALUES (',1)[1][:-2]],quotechar="'",escapechar='\\',skipinitialspace=True))
    assert len(values)==len(columns)
    row = dict(zip(columns,values))
    if row['MobIdentifier'] in public_keys:
        stats[row['MobIdentifier']] = {key:int(row[key]) for key in allowed}
for mob in data['mobs']:
    mob['stats'] = stats.get(mob['key'])

cell_w,cell_h,columns_n = 56,64,24
unique = []
hash_to_index = {}
sprite_map = {}
for key,file in inputs.items():
    if not file:
        continue
    image = Image.open(file).convert('RGBA')
    bbox = image.getbbox()
    if not bbox:
        continue
    image = image.crop(bbox)
    image.thumbnail((cell_w-4,cell_h-4),Image.Resampling.NEAREST)
    tile = Image.new('RGBA',(cell_w,cell_h))
    tile.alpha_composite(image,((cell_w-image.width)//2,cell_h-3-image.height))
    digest = hashlib.sha256(tile.tobytes()).digest()
    if digest not in hash_to_index:
        hash_to_index[digest] = len(unique)
        unique.append(tile)
    index = hash_to_index[digest]
    sprite_map[key] = [(index%columns_n)*cell_w,(index//columns_n)*cell_h]
atlas = Image.new('RGBA',(columns_n*cell_w,math.ceil(len(unique)/columns_n)*cell_h))
for index,tile in enumerate(unique):
    atlas.alpha_composite(tile,((index%columns_n)*cell_w,(index//columns_n)*cell_h))
buffer = io.BytesIO()
atlas.save(buffer,format='WEBP',lossless=True,method=6,exact=True)
decoded = Image.open(io.BytesIO(buffer.getvalue())).convert('RGBA')
assert decoded.tobytes() == atlas.tobytes(), 'Atlas lossless berubah.'
encoded = base64.b64encode(buffer.getvalue()).decode('ascii')
data['atlas'] = {'image':'data:image/webp;base64,'+encoded,'width':atlas.width,'height':atlas.height,'cellWidth':cell_w,'cellHeight':cell_h,'sprites':sprite_map}
result = json.dumps(data,separators=(',',':'),ensure_ascii=False)
(project/'data/mobs-public.json').write_text(result,encoding='utf-8')
(project/'data/mob-thumbnails.webp').write_bytes(buffer.getvalue())
print(json.dumps({'mobs':len(data['mobs']),'statRows':len(stats),'uniqueThumbnails':len(unique),'atlasWebpBytes':len(buffer.getvalue()),'losslessVerified':True,'publicBundleBytes':len(result.encode('utf-8'))}))

# Preserve the framed, larger presentation whenever the thumbnail dataset is refreshed.
import subprocess
import sys
subprocess.run([sys.executable,str(project/"tools/prepare-mob-presentation.py")],check=True)

if args.lua:
    subprocess.run([sys.executable,str(project/"tools/prepare-wiki-gameplay.py"),"--lua",str(args.lua)],check=True)
