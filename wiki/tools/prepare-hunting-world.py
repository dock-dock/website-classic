"""Extend the static hunting guide using an offline SQL backup and active Lua spawns."""
from pathlib import Path
import argparse
import collections
import importlib.util
import json
import re
import sys

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--sql', type=Path, required=True)
parser.add_argument('--lua', type=Path, required=True)
parser.add_argument('--lua-runtime', type=Path, required=True)
parser.add_argument('--audit', type=Path, required=True)
args = parser.parse_args()
project = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('mob_export', Path(__file__).with_name('prepare-mob-details.py'))
reader = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reader)
sys.path.insert(0, str(args.lua_runtime))
from lupa.lua51 import LuaRuntime

load = lambda name: json.loads((project / 'data' / name).read_text(encoding='utf-8'))
atlas = load('maps-public.json')
guide = load('hunting-public.json')
public_mobs = {row['key']: row for row in load('mobs-public.json')['mobs']}
maps = {row['mapId']: row for row in atlas['maps']}
sql = args.sql.read_text(encoding='utf-8-sig')
database = {int(row['MobId']): row for row in reader.sql_rows(sql, 'Mobs')}
map_database = {int(row['MapId']): row for row in reader.sql_rows(sql, 'Maps')}
source = reader.active((args.lua / 'NPCs/mobSpawnHandler.lua').read_text(encoding='utf-8-sig'))
spawns = collections.defaultdict(set)
bosses = {mid for mid, row in database.items() if row['MobIsBoss'] == '1'}
for match in re.finditer(r'MobSpawnHandlerNpc\.handleSpawn\(npc,\s*(\d+),\s*\{([\d,\s]+)\}', source):
    mid = int(match[1])
    if mid in maps and mid != 108:
        spawns[mid].update(map(int, re.findall(r'\d+', match[2])))
for match in re.finditer(r'MobSpawnHandlerNpc\.bossSpawn\(npc,\s*(\d+|\{[\d,\s]+\}),\s*(\d+|\{[\d,\s]+\})(?:,\s*\d+)?\s*\)', source):
    ids = set(map(int, re.findall(r'\d+', match[2])))
    bosses.update(ids)
    for mid in map(int, re.findall(r'\d+', match[1])):
        if mid in maps and mid != 108:
            spawns[mid].update(ids)
for server in (0, 1):
    for row in reader.sql_rows(sql, 'Spawns' + str(server)):
        mid = int(row['SpnMapId'])
        if mid in maps and mid != 108 and int(map_database[mid]['MapServer']) == server:
            spawns[mid].add(int(row['SpnMobId']))

regions = [
    {'key': 'buya', 'name': 'Buya', 'icon': '🏯', 'mapKey': 'buya'},
    {'key': 'kugnae', 'name': 'Kugnae', 'icon': '🏰', 'mapKey': 'kugnae'},
    {'key': 'belantara', 'name': 'Hutan Belantara', 'icon': '🌳', 'mapKey': maps[5000]['key']},
    {'key': 'jepang', 'name': 'Jepang', 'icon': '🌸', 'mapKey': maps[6001]['key']},
    {'key': 'mistik', 'name': 'Mistik I · Non-PK', 'icon': '🌿', 'mapKey': maps[3001]['key']},
    {'key': 'pk', 'name': 'Mistik I · PK', 'icon': '⚔️', 'mapKey': maps[3001]['key']},
    {'key': 'mistik2', 'name': 'Mistik II', 'icon': '🔮', 'mapKey': maps[8000]['key']},
    {'key': 'kutub', 'name': 'Artic Land', 'icon': '❄️', 'mapKey': maps[4000]['key']},
    {'key': 'perampok', 'name': 'Gunung Perampok', 'icon': '⛰️', 'mapKey': maps[4201]['key']},
    {'key': 'padang', 'name': 'Padang Nan Luas', 'icon': '🌾', 'mapKey': maps[30402]['key']},
    {'key': 'nagnang', 'name': 'Nagnang', 'icon': '⛩️', 'mapKey': maps[2500]['key']},
    {'key': 'lainnya', 'name': 'Wilayah lainnya', 'icon': '🧭', 'mapKey': None},
]
region_by_key = {row['key']: row for row in regions}

def region_for(mid):
    if 1000 <= mid < 2000:
        return 'buya'
    if 2000 <= mid < 2500:
        return 'kugnae'
    if 2500 <= mid < 2600:
        return 'nagnang'
    if 5000 <= mid < 6000:
        return 'belantara'
    if 6000 <= mid < 6200:
        return 'jepang'
    if 4000 <= mid < 4100:
        return 'kutub'
    if 4200 <= mid < 4300:
        return 'perampok'
    if 30400 <= mid < 30500:
        return 'padang'
    return 'lainnya'

def recommend(levels, minimum=1):
    normal = [level for level in levels if level != 99]
    if not normal:
        return 'Lv. 99' if 99 in levels else 'Area boss / quest'
    low, high = max(minimum, max(normal) - 4, 1), min(min(normal) + 28, 99)
    if low > high:
        ranges = []
        for level in normal:
            lower, upper = max(minimum, level - 4, 1), min(level + 28, 99)
            player_range = str(lower) + ('–' + str(upper) if lower != upper else '') if lower <= upper else '99'
            ranges.append('Monster Lv. ' + str(level) + ': pemain Lv. ' + player_range)
        result = '; '.join(ranges)
    else:
        result = 'Lv. ' + str(low) + ('–' + str(high) if low != high else '')
    if 99 in levels:
        result += '; monster Lv. 99 untuk Lv. 99'
    return result

# Read actual walk checks, using them only to describe the public entrance.
runtime = LuaRuntime(unpack_returned_tuples=True)
runtime.execute('''
async = function(fn) return fn end
pushBack = function(player) player.blocked = true end
anim = function() end
function entrancePlayer(level, m, x, y)
    return {level = level, m = m, x = x, y = y,
            sendMinitext = function() end}
end
''')
for name in ('buya_req.lua', 'pbj_req.lua', 'kuburan_kugnae.lua'):
    runtime.execute((args.lua / 'ALFI/cave_req' / name).read_text(encoding='utf-8-sig'))
gate_by_map = {}
for source_map in (1001, 2000, 2036, 6200):
    for portal in maps.get(source_map, {}).get('portals', []):
        destination = portal.get('mapId')
        for level in range(1, 100):
            player = runtime.globals().entrancePlayer(level, source_map, portal['x'], portal['y'])
            runtime.globals().buya_req.walk(player, source_map, portal['x'], portal['y'])
            runtime.globals().kugnae_req.walk(player, source_map, portal['x'], portal['y'])
            runtime.globals().pbj_req.walk(player, source_map, portal['x'], portal['y'])
            runtime.globals().grave_cave.onWalk(player)
            if not player.blocked:
                if level > 1:
                    gate_by_map[destination] = level
                break

def monsters(mid):
    result = []
    for mob_id in sorted(spawns[mid]):
        row = database.get(mob_id)
        if not row or not 1 <= int(row['MobLevel']) <= 99:
            continue
        key = row['MobIdentifier']
        result.append({'name': row['MobDescription'], 'level': int(row['MobLevel']),
                       'boss': mob_id in bosses, 'key': key if key in public_mobs else None})
    return sorted(result, key=lambda row: (row['boss'], row['level'], row['name']))

rows = [row for row in guide['caves'] if row['group'] in ('mistik', 'pk', 'mistik2')]
for row in rows:
    row['areas'] = []
family_by_key = {row['key']: row for row in rows}
for mid, place in maps.items():
    if mid not in (660, 3001, 8000) and place.get('hunting', {}).get('key') not in family_by_key:
        place.pop('hunting', None)
grouped = {}
audit = []
for mid in sorted(spawns):
    mob_rows = monsters(mid)
    if not mob_rows:
        continue
    place = maps[mid]
    family = family_by_key.get(place.get('hunting', {}).get('key'))
    if not family:
        # Quest rooms already carry a dedicated explanation, not a hunting range.
        if place.get('hunting', {}).get('mode') == 'Ruang quest':
            continue
        region = region_for(mid)
        name = re.sub(r'\s+\d+$', '', place['name']).strip()
        group_key = (region, name)
        if group_key not in grouped:
            region_meta = region_by_key[region]
            grouped[group_key] = {'key': 'world-' + str(mid), 'group': region, 'name': name,
                                  'icon': region_meta['icon'], 'mode': region_meta['name'],
                                  'mapKey': place['key'], 'entry': '', 'available': True,
                                  'monsterLevels': [], 'recommended': '', 'note': '', 'areas': []}
        family = grouped[group_key]
    levels = sorted({row['level'] for row in mob_rows if not row['boss']})
    area = {'mapKey': place['key'], 'name': place['name'], 'monsterLevels': levels,
            'recommended': recommend(levels), 'monsters': mob_rows}
    family['areas'].append(area)
    audit.append({'mapId': mid, 'group': family['key'], 'mobIds': sorted(spawns[mid]),
                  'ordinaryLevels': levels})

for family in rows:
    match = re.search(r'Level (\d+)', family['entry'])
    minimum = int(match[1]) if match else 1
    for area in family['areas']:
        area['recommended'] = recommend(area['monsterLevels'], minimum)
        target = next(row for row in maps.values() if row['key'] == area['mapKey'])
        target['hunting'] = {key: family[key] for key in ('key', 'name', 'icon', 'mode', 'entry', 'available', 'note')}
        target['hunting'].update({'monsterLevels': area['monsterLevels'], 'recommended': area['recommended'] if family['available'] else 'Belum dibuka'})
    if family['areas']:
        family['monsterLevels'] = sorted({level for area in family['areas'] for level in area['monsterLevels']})
        if family['available']:
            family['recommended'] = recommend(family['monsterLevels'], minimum)

for family in grouped.values():
    area_ids = {next(mid for mid, row in maps.items() if row['key'] == area['mapKey']) for area in family['areas']}
    minimum = max((gate_by_map[mid] for mid in area_ids if mid in gate_by_map), default=1)
    levels = sorted({level for area in family['areas'] for level in area['monsterLevels']})
    family['monsterLevels'] = levels
    family['entry'] = 'Level ' + str(minimum) + '+' if minimum > 1 else 'Syarat khusus belum terverifikasi'
    family['recommended'] = recommend(levels, minimum)
    family['note'] = 'Daftar monster mengikuti spawn di tiap map. Boss dipisahkan dari acuan level hunting.'
    if minimum == 1:
        family['note'] += ' Rentang level hunting bukan syarat izin masuk; ikuti ketentuan pintu atau quest di dalam game.'
    if family['group'] == 'lainnya':
        family['note'] += ' Akses area event / quest mengikuti kondisi dalam game.'
    for area in family['areas']:
        area['recommended'] = recommend(area['monsterLevels'], minimum)
        target = next(row for row in maps.values() if row['key'] == area['mapKey'])
        target['hunting'] = {key: family[key] for key in ('key', 'name', 'icon', 'mode', 'entry', 'available', 'note')}
        target['hunting'].update({'monsterLevels': area['monsterLevels'], 'recommended': area['recommended']})
    rows.append(family)
rows.sort(key=lambda row: (next(i for i, r in enumerate(regions) if r['key'] == row['group']), row['name']))
guide.update({'asOf': '2026-11-19', 'regions': regions, 'caves': rows})
for filename, payload in [('hunting-public.json', guide), ('maps-public.json', atlas)]:
    (project / 'data' / filename).write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding='utf-8')
report = {'areas': audit, 'groups': len(rows), 'regions': collections.Counter(row['group'] for row in rows),
          'source': str(args.lua), 'sql': str(args.sql), 'entryLevels': gate_by_map,
          'mappedSpawnAreas': len(audit), 'ordinaryMobTypes': len({mob_id for row in audit for mob_id in row['mobIds']
              if mob_id not in bosses and mob_id in database and 1 <= int(database[mob_id]['MobLevel']) <= 99})}
args.audit.write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps({key: report[key] for key in ('groups', 'regions', 'mappedSpawnAreas', 'ordinaryMobTypes')}))
