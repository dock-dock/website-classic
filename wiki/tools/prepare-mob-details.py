"""Export only public drop quantities and spawn-area descriptions from offline sources."""
from pathlib import Path
import argparse
import ast
import collections
import csv
import json
import re


def active(text):
    # Preserve quoted strings while removing Lua line/long comments.
    pattern = r'("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')|--\[(=*)\[.*?\]\2\]|--[^\n]*'
    return re.sub(pattern, lambda m: m[1] or '', text, flags=re.S)


class LiteralTable:
    """Small literal-only Lua reader; never executes server code."""
    token = re.compile(r'\s*(?:("(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\')|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([A-Za-z_]\w*)|([{}\[\]=,;]))')

    def __init__(self, text):
        self.text = text
        self.pos = 0
        self.current = None
        self.next()

    def next(self):
        m = self.token.match(self.text, self.pos)
        if m is None:
            raise ValueError('Unsupported Lua literal near ' + self.text[self.pos:self.pos+40])
        self.current = m.group(m.lastindex)
        self.pos = m.end()

    def take(self, expected):
        assert self.current == expected, (self.current, expected)
        self.next()

    def value(self):
        value = self.current
        if value == '{':
            self.next()
            result = {}
            index = 1
            while self.current != '}':
                if self.current == '[':
                    self.next()
                    key = self.value()
                    self.take(']')
                    self.take('=')
                    result[key] = self.value()
                elif re.fullmatch(r'[A-Za-z_]\w*', self.current):
                    key = self.current
                    self.next()
                    self.take('=')
                    result[key] = self.value()
                else:
                    result[index] = self.value()
                    index += 1
                if self.current in (',', ';'):
                    self.next()
                else:
                    assert self.current == '}'
            self.next()
            return result
        self.next()
        if value[0] in ('"', "'"):
            return ast.literal_eval(value)
        return float(value) if any(c in value for c in '.eE') else int(value)


def sql_rows(text, table):
    start = text.find('CREATE TABLE `' + table + '`')
    if start < 0:
        return
    columns = re.findall(r'^\s+`([^`]+)`', text[start:text.index(';', start)], re.M)
    prefix = 'INSERT INTO `' + table + '` VALUES ('
    for line in text.splitlines():
        if line.startswith(prefix):
            values = next(csv.reader([line[len(prefix):-2]], quotechar="'", escapechar='\\', skipinitialspace=True))
            assert len(values) == len(columns)
            yield dict(zip(columns, values))


def loot_amounts(entry, allowed):
    maximum = collections.defaultdict(int)
    loot = entry.get('loot', {})
    for i, item in loot.get('items', {}).items():
        amount = loot.get('amounts', {}).get(i, 0)
        if isinstance(item, str) and amount > 0:
            maximum[item] += int(amount)
    # At most one rare item is selected by the existing server handler.
    for item in set(entry.get('rareLoot', {}).get('items', {}).values()):
        if isinstance(item, str):
            maximum[item] += 1
    return {item: {'minAmount':1, 'maxAmount':maximum[item]}
            for item in allowed if maximum[item] > 0}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--lua', type=Path, required=True)
    parser.add_argument('--sql', type=Path, required=True)
    parser.add_argument('--project', type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    project = args.project
    data = json.loads((project/'data/mobs-public.json').read_text(encoding='utf-8'))
    atlas = json.loads((project/'data/maps-public.json').read_text(encoding='utf-8'))
    maps = {int(m['mapId']):m for m in atlas['maps']}
    sql = args.sql.read_text(encoding='utf-8-sig')
    database = {int(m['MobId']):m for m in sql_rows(sql, 'Mobs')}
    ids = {m['MobIdentifier']:int(m['MobId']) for m in database.values()}
    text = active((args.lua/'Mobs/MobDrops.lua').read_text(encoding='utf-8-sig'))
    literal = text.split('local _mobDropsTable =', 1)[1]
    drops = LiteralTable(literal).value()
    spawn_text = active((args.lua/'NPCs/mobSpawnHandler.lua').read_text(encoding='utf-8-sig'))
    spawns = collections.defaultdict(dict)
    boss_ids = set()
    for match in re.finditer(r'MobSpawnHandlerNpc\.handleSpawn\(npc,\s*(\d+),\s*\{([\d,\s]+)\},\s*\{[\d,\s]+\},\s*(\d+)\b', spawn_text):
        mid, seconds = int(match[1]), int(match[3])
        if mid in maps:
            for mob_id in map(int, re.findall(r'\d+',match[2])):
                spawns[mob_id][mid] = {'mapId':mid,'name':maps[mid]['name'],'seconds':seconds,'kind':'interval'}
    for match in re.finditer(r'MobSpawnHandlerNpc\.bossSpawn\(npc,\s*(\d+|\{[\d,\s]+\}),\s*(\d+|\{[\d,\s]+\})(?:,\s*\d+)?\s*\)', spawn_text):
        map_ids = list(map(int, re.findall(r'\d+', match[1])))
        mob_ids = list(map(int, re.findall(r'\d+', match[2])))
        boss_ids.update(mob_ids)
        for mid in map_ids:
            if mid in maps:
                for mob_id in mob_ids:
                    spawns[mob_id][mid] = {'mapId':mid,'name':maps[mid]['name'],'seconds':None,'kind':'conditional'}
    for table in ('Spawns0','Spawns1'):
        for row in sql_rows(sql, table):
            mid, mob_id = int(row['SpnMapId']), int(row['SpnMobId'])
            seconds = int(database.get(mob_id, {}).get('MobSpawnTime', 0))
            if mid in maps and mid not in spawns[mob_id] and seconds > 0:
                spawns[mob_id][mid] = {'mapId':mid,'name':maps[mid]['name'],'seconds':seconds,'kind':'interval'}
    result = {}
    for mob in data['mobs']:
        key = mob['key']
        mob_id = ids.get(key)
        amounts = loot_amounts(drops.get(key, {}), mob['drops'])
        if key == 'warthog' and 'kendi_air_suci' in amounts:
            amounts['kendi_air_suci']['condition'] = 'Syarat quest berlaku'
        areas = sorted(spawns[mob_id].values(), key=lambda a:(a['name'],a['mapId']))
        result[key] = {'dropAmounts':amounts,'spawnAreas':areas,'isBoss':mob_id in boss_ids or database.get(mob_id, {}).get('MobIsBoss') == '1'}
    # Reconcile these public cave groups with active literal spawn calls.
    # Existing category names and entrance coordinates are retained.
    groups = [
        ('location-24',3011,3018), ('location-25',3031,3040),
        ('location-26',3051,3058), ('location-27',3071,3079),
        ('location-28',3091,3099), ('location-29',3111,3118),
        ('location-30',3130,3140), ('location-31',3161,3170),
        ('location-32',3181,3190), ('location-33',3201,3211),
        ('location-34',3251,3259), ('location-35',3021,3028),
        ('location-36',3041,3050), ('location-37',3061,3068),
        ('location-38',3081,3088), ('location-39',3271,3279),
        ('location-40',3121,3128), ('location-41',3141,3151),
        ('location-42',3171,3180), ('location-43',3191,3200),
        ('location-44',3231,3241), ('location-45',3261,3269),
        ('location-50',8001,8010), ('location-51',8011,8020),
        ('location-52',8021,8030), ('location-53',8031,8040),
        ('location-54',8041,8050), ('location-55',8051,8060),
        ('location-56',8061,8071), ('location-57',8081,8090),
        ('mistik-naga',3340,3349), ('mistik-pk-naga',3350,3359),
    ]
    places = {place['key']:place for place in data['locations']}
    places['mistik-naga'] = {'key':'mistik-naga','name':'Goa Naga - Mistik Nexia','region':'mistik','coords':None,'dropMap':{}}
    places['mistik-pk-naga'] = {'key':'mistik-pk-naga','name':'Goa Naga PK - Mistik Nexia','region':'pk','coords':None,'dropMap':{}}
    locations = []
    for key, first, last in groups:
        place = dict(places[key])
        map_ids = [mid for mid in range(first,last+1) if mid in maps]
        keys = [mob['key'] for mob in data['mobs']
                if any(mid in spawns[ids.get(mob['key'])] for mid in map_ids)]
        assert keys, 'No source spawns found for cave '+key
        previous = place.get('dropMap', {})
        place['mapIds'] = map_ids
        place['mobs'] = keys
        place['dropMap'] = {mob_key:previous.get(mob_key, next(mob['drops'] for mob in data['mobs'] if mob['key']==mob_key)) for mob_key in keys}
        locations.append(place)
    output = args.output or project/'data/mob-details-public.json'
    output.write_text(json.dumps({'asOf':'15 November 2026','mobs':result,'locations':locations}, ensure_ascii=False,separators=(',',':')), encoding='utf-8')
    print(json.dumps({'mobsWithAmounts':sum(bool(m['dropAmounts']) for m in result.values()),
                      'mobsWithSpawn':sum(bool(m['spawnAreas']) for m in result.values()),
                      'rubah_perak':result.get('rubah_perak')}))


if __name__ == '__main__':
    main()
