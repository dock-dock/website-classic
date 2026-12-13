"""Build the standalone local Wiki. Only Python's standard library is needed."""
from pathlib import Path
import html
import hashlib
import json
import math
import re

project = Path(__file__).resolve().parents[1]
source = project / 'src'

def read(name):
    return (source / name).read_text(encoding='utf-8')

def public_mob_data(payload):
    # Calculate display values locally. Do not publish server formula settings.
    policy = payload.pop('gameplayRules', {})
    details_path = project / 'data/mob-details-public.json'
    extra_data = json.loads(details_path.read_text(encoding='utf-8')) if details_path.exists() else {}
    details = extra_data.get('mobs', {})
    overlays = {place['key']:place for place in extra_data.get('locations', [])}
    places = {place['key']:place for place in payload.get('locations', [])}
    places.update(overlays)
    payload['locations'] = list(places.values())
    for mob in payload.get('mobs', []):
        extra = details.get(mob['key'], {})
        if extra.get('isBoss') is True:
            mob['boss'] = 1
        if overlays:
            mob['locations'] = [key for key in mob.get('locations', []) if key not in overlays]
            mob['locations'].extend(place['key'] for place in overlays.values() if mob['key'] in place['mobs'])
        mob.pop('dropRates', None)
        # Publish quantities only, even when an older metadata file contains odds.
        amounts = extra.get('dropAmounts', extra.get('dropRates', {}))
        mob['dropAmounts'] = {
            key: {field: row[field] for field in ('minAmount', 'maxAmount', 'condition') if field in row}
            for key, row in amounts.items()
        }
        mob['spawnAreas'] = extra.get('spawnAreas', [])
    for mob in payload.get('mobs', []):
        stats = mob.get('stats') or {}
        rules = mob.get('gameplay') or {}
        hp = float(stats.get('MobVita') or 0)
        if hp > 0 and rules.get('hpMode') == 'global-random' and policy:
            decrease = policy['hpDecrease']
            increase = policy['hpIncrease']
            mob['hpRanges'] = [
                [int(hp - math.floor(hp * decrease[1] / 100)), int(hp - math.floor(hp * decrease[0] / 100))],
                [int(hp + math.floor(hp * increase[0] / 100)), int(hp + math.floor(hp * increase[1] / 100))],
            ]
        experience = float(stats.get('MobExperience') or 0)
        mob['expEstimate'] = None
        if experience > 0 and rules.get('expMode') == 'standard' and 'xpFactor' in policy:
            mob['expEstimate'] = math.ceil(experience * policy['xpFactor'])
        stats.pop('MobExperience', None)
        stats.pop('MobVita', None)
        rules.pop('expMode', None)
    return payload

def with_data(fragment, token, filename):
    payload = json.loads((project / 'data' / filename).read_text(encoding='utf-8'))
    if filename == 'mobs-public.json':
        payload = public_mob_data(payload)
    assert fragment.count(token) == 1, token
    return fragment.replace(token, json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/'))

def public_catalog(fragment, equipment_fragment):
    prefix = 'window.NexiaWikiItemData='
    text = (project / 'data/items-public.js').read_text(encoding='utf-8').strip()
    assert text.startswith(prefix)
    public = json.loads(text[len(prefix):].rstrip(';'))
    pattern = re.compile(r'(<script type="application/json" id="nw-data">)(.*?)(</script>)', re.S)
    match = pattern.search(fragment)
    assert match is not None
    payload = json.loads(match[2])
    payload['stats'] = {key:public['equipment'][key] for key in payload['items'] if key in public['equipment']}
    payload['sources'] = {key:public['sources'].get(key, []) for key in payload['items']}
    encoded = json.dumps(payload, ensure_ascii=False, separators=(',', ':')).replace('</', '<\\/')
    fragment = fragment[:match.start(2)] + encoded + fragment[match.end(2):]
    inspection_style = '\n'.join(line.replace('#nx-equip', '#nexia-wiki-preview')
        for line in equipment_fragment.splitlines() if line.startswith('#nx-equip .eq-inspect'))
    fragment = fragment.replace('__RECIPE_INSPECTION_STYLE__', inspection_style)
    return fragment.replace('__RECIPE_BROWSER_SCRIPT__', read('recipe-browser.js'))

document = read('document.html').replace('__WIKI_ROUTING__', read('wiki-navigation.js'))
shell = read('classic-shell.html')
equip = read('nexia-equip-prototype.html')
mobs = with_data(read('mob-browser.html'), '__MOB_DATA__', 'mobs-public.json')
maps = with_data(read('map-browser.html'), '__MAP_DATA__', 'maps-public.json')
maps = maps.replace('__MAP_MATH__', read('map-math.js')).replace('__MAP_SCRIPT__', read('map-browser.js'))
skills = with_data(read('skills-browser.html'), '__SKILLS_DATA__', 'skills-public.json')
quests = with_data(read('quest-browser.html'), '__QUEST_DATA__', 'quests-public.json')
hunting = with_data(read('hunting-browser.html'), '__HUNTING_DATA__', 'hunting-public.json')
hunting = hunting.replace('__HUNTING_SCRIPT__', read('hunting-browser.js'))
guides = with_data(read('guide-browser.html'), '__GUIDE_DATA__', 'guides-public.json')
guides = guides.replace('__QUEST_FRAGMENT__', quests).replace('__HUNTING_FRAGMENT__', hunting)
fragments = {
    '__EQUIP_FRAGMENT__': equip,
    '__MOB_FRAGMENT__': mobs,
    '__CATALOG_FRAGMENT__': public_catalog(read('nexia-wiki-preview.html'), equip),
    '__MAP_FRAGMENT__': maps,
    '__SKILLS_FRAGMENT__': skills,
    '__GUIDE_FRAGMENT__': guides,
}
assembled = shell
for token, fragment in fragments.items():
    assert assembled.count(token) == 1, token
    assembled = assembled.replace(token, fragment)

symbols = {'swords': '⚔️', 'sword': '⚔️', 'search': '🔍', 'hammer': '🔨', 'book-open': '📖', 'skull': '🐉', 'sun-moon': '🌗', 'chevron-right': '→', 'chevron-left': '←'}
def icons(text):
    return re.sub(r'<i\s+data-lucide="([^"]+)"[^>]*></i>', lambda match: '<span aria-hidden="true">'+symbols.get(match[1], '✦')+'</span>', text)

def write_page(filename, title, content, head=''):
    output = document.replace('__TITLE__', html.escape(title)).replace('__HEAD__', head).replace('__CONTENT__', icons(content))
    assert not re.search(r'__[A-Z_]+__', output), filename
    assert '<iframe' not in output
    (project / filename).write_text(output, encoding='utf-8')
    print(filename, len(output.encode('utf-8')), 'bytes')

for filename, initial, title, fragment in [
    ('index.html', 'explore', 'Nexia Classic Wiki — Jelajah Kerajaan', 'wiki-assembled.html'),
    ('database.html', 'recipes', 'Nexia Classic Wiki — Kreasi', 'catalog-assembled.html'),
    ('monsters.html', 'mobs', 'Nexia Classic Wiki — Monster & Lokasi', 'mobs-assembled.html'),
    ('maps.html', 'maps', 'Nexia Classic Wiki — Map & Portal', 'maps-assembled.html'),
    ('skills.html', 'skills', 'Nexia Classic Wiki — Skills & Subpath', 'skills-assembled.html'),
    ('guide.html', 'guide', 'Nexia Classic Wiki — Guide Petualang', 'guide-assembled.html'),
]:
    content = assembled.replace('data-page="explore"', f'data-page="{initial}"', 1)
    (source / fragment).write_text(content, encoding='utf-8')
    write_page(filename, title, content)

item_equip = re.sub(r'(<script type="application/json" id="eq-public-data">).*?(</script>)', r'\g<1>{}\g<2>', equip, flags=re.S)
common_style = re.search(r'<style>(.*?)</style>', shell, re.S).group(1)
item_page = read('item-page.html').replace('__EQUIP_FRAGMENT__', item_equip).replace('__CLASSIC_STYLE__', common_style)
write_page('item.html', 'Detail Item — Nexia Classic Wiki', item_page, '<script src="data/items-public.js?v='+hashlib.sha256((project / 'data/items-public.js').read_bytes()).hexdigest()[:16]+'"></script>')
