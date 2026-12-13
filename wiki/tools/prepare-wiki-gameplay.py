"""Public, offline descriptions of known Lua routes and spawn/EXP rules."""
from pathlib import Path
import argparse,hashlib,json,math,re

project=Path(__file__).resolve().parents[1]
parser=argparse.ArgumentParser()
parser.add_argument('--lua',type=Path,required=True,help='rtklua/Accepted')
args=parser.parse_args()
lua=args.lua
def active(path):
    text=path.read_text(encoding='utf-8-sig',errors='replace')
    text=re.sub(r'--\[\[.*?\]\]','',text,flags=re.S)
    return '\n'.join(line.split('--',1)[0] for line in text.splitlines())

first=active(lua/'ALFI/cave_req/mythic_cave.lua')
second=active(lua/'ALFI/cave_req/mythic_cave2.lua')
spawn=active(lua/'AI/mob_on_spawn.lua')
exp=active(lua/'Scripts/exp.lua')
assert 'math.random(15, 30)' in spawn and 'math.random(5, 10)' in spawn
assert 'finalxp = finalxp * 0.65' in exp
assert 'finalxp = finalxp * core.gameRegistry["xprate"]' in exp

maps_file=project/'data/maps-public.json'
atlas=json.loads(maps_file.read_text(encoding='utf-8'))
maps={m['mapId']:m for m in atlas['maps']}
# Entrance tiles come from walk(), destination coordinates from entrance().
caves=[
    ('Kelinci','Kelinci',49,11,3011,3021,14,20,8001,14,20,'🐇'),
    ('Tikus','Tikus',9,11,3091,3271,12,18,8041,12,18,'🐀'),
    ('Ular','Ular',40,24,3181,3191,18,19,None,0,0,'🐍'),
    ('Anjing','Anjing',18,24,3051,3061,11,26,8021,13,2,'🐕'),
    ('Ayam','Ayam',48,29,3071,3081,14,2,8031,14,1,'🐓'),
    ('Harimau','Harimau',10,29,3251,3261,26,25,None,0,0,'🐅'),
    ('Domba','Domba',41,38,3201,3231,1,15,None,0,0,'🐐'),
    ('Babi','Babi',17,38,3161,3171,5,23,8081,5,23,'🐗'),
    ('Monyet','Kera',43,47,3031,3041,1,1,8011,1,1,'🐒'),
    ('Kuda','Kuda',15,47,3111,3121,12,10,8051,25,32,'🐎'),
    ('Lembu','Lembu',29,44,3130,3141,2,2,8061,2,27,'🐂'),
    ('Naga','Naga',29,31,3340,3350,5,10,None,0,0,'🐉'),
]
def route(mid,x,y,name,icon,enabled=True,note=''):
    if mid is None:
        return {'name':name,'icon':icon,'available':False,'note':note or 'Belum dibuka.'}
    assert mid in maps
    assert 0<=x<maps[mid]['columns'] and 0<=y<maps[mid]['rows']
    return {'name':name,'icon':icon,'mapId':mid,'toX':x,'toY':y,'available':enabled,'note':note,'destinationNpcs':sorted({n['name'] for n in maps[mid]['npcs']})}

for mid in [3001,8000]:
    maps[mid]['portals']=[p for p in maps[mid]['portals'] if p.get('source')!='lua-mythic']
for name,name2,x,y,normal,pk,tx,ty,dest2,x2,y2,icon in caves:
    assert 'entrance(player, "'+name+'")' in first
    assert re.search(r'player:warp\('+str(normal)+r',\s*'+str(tx)+r',\s*'+str(ty)+r'\)',first)
    assert re.search(r'player:warp\('+str(pk)+r',\s*'+str(tx)+r',\s*'+str(ty)+r'\)',first)
    normal_open=name!='Naga'
    options=[route(normal,tx,ty,'Mistik '+name,icon,normal_open,'Sedang diperbaiki.' if not normal_open else ''),route(pk,tx,ty,'Mistik '+name+' PK','⚔️')]
    maps[3001]['portals'].append({'name':'Gua '+name,'icon':icon,'x':x,'y':y,'mapId':pk if not normal_open else normal,'toX':tx,'toY':ty,'options':options,'source':'lua-mythic','destinationNpcs':[]})
    assert 'entrance(player, "'+name2+'")' in second
    if dest2:
        assert 'player:warp('+str(dest2)+',' in second
        choice=route(dest2,x2,y2,'Mistik '+name2+' II',icon,note='Titik masuk dapat dipilih acak dalam game.' if name2 in ['Ayam','Lembu'] else '')
    else:
        # The walk trigger exists, while its entrance block is commented out.
        assert not re.search(r'player:warp\('+(str({'Ular':8091,'Domba':8101,'Harimau':8111,'Naga':8121}[name2]))+r',',second)
        choice=route(None,0,0,'Mistik '+name2+' II',icon)
    portal={'name':'Gua '+name2+' II','icon':icon,'x':x,'y':18 if name2=='Naga' else y,'options':[choice],'source':'lua-mythic','destinationNpcs':[]}
    if dest2:
        portal.update({'mapId':dest2,'toX':x2,'toY':y2})
    maps[8000]['portals'].append(portal)
maps_file.write_text(json.dumps(atlas,ensure_ascii=False,separators=(',',':')),encoding='utf-8')

# Detect per-monster spawn/area overrides instead of presenting database rows as final values.
mob_file=project/'data/mobs-public.json'
data=json.loads(mob_file.read_text(encoding='utf-8'))
keys={m['key'] for m in data['mobs']}
definitions={}
tables={}
for file in lua.rglob('*.lua'):
    text=active(file)
    for match in re.finditer(r'(?m)^([A-Za-z_]\w*)\s*=\s*\{',text):
        if match[1] in keys:
            tables[match[1]]=text[match.start():]
    for match in re.finditer(r'(?m)^([A-Za-z_]\w*)\s*=\s*function\b',text):
        definitions[match[1]]=text[match.start():]

def spawn_body(text):
    match=re.search(r'\bon_spawn\s*=\s*function\([^)]*\)',text)
    if not match:
        return ''
    # The next table callback marks the end of the spawn callback in this codebase.
    following=re.search(r'(?m)^\s*(?:on_healed|on_attacked|move|attack|before_death|after_death|on_death)\s*=\s*function',text[match.end():])
    return text[match.end():match.end()+following.start()] if following else text[match.end():]

def custom_kind(text):
    if re.search(r'mob\.maxHealth\s*=|reduceMobVita\s*\(|set\w*Difficulty\s*\(',text):
        return True
    for call in set(re.findall(r'\b([A-Za-z_]\w*)\(',text)):
        helper=definitions.get(call,'')
        if re.search(r'mob\.maxHealth\s*=|mob\.experience\s*=',helper):
            return True
    return False

for mob in data['mobs']:
    text=tables.get(mob['key'],'')
    custom=custom_kind(text)
    exp_custom=bool(re.search(r'mob\.experience\s*=|set\w*Difficulty\s*\(',text))
    for call in set(re.findall(r'\b([A-Za-z_]\w*)\(',text)):
        if re.search(r'mob\.experience\s*=',definitions.get(call,'')):
            exp_custom=True
    rules={'hpMode':'variable' if custom else 'global-random','expMode':'variable' if exp_custom else 'standard'}
    body=spawn_body(text)
    fixed=re.findall(r'mob\.maxHealth\s*=\s*(\d+)\s*(?:\n|$)',body)
    if len(fixed)==1 and not re.search(r'\b(if|elseif|for|while)\b',body):
        rules.update({'hpMode':'fixed','hpValue':int(fixed[0])})
    mob['gameplay']=rules
data['gameplayRules']={'hpDecrease':[5,10],'hpIncrease':[15,30],'xpFactor':0.65,'referenceLevel':99,'referenceRate':1,'source':'Lua lokal','xpNote':'Contoh solo level 99, rate 1×, tanpa bonus. Level, grup, rate server, event, dan scroll mengubah hasil sebenarnya.'}
mob_file.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(json.dumps({'scriptEntrances':24,'dynamicHpMobs':sum(m['gameplay']['hpMode']=='variable' for m in data['mobs']),'fixedHpMobs':sum(m['gameplay']['hpMode']=='fixed' for m in data['mobs']),'dynamicExpMobs':sum(m['gameplay']['expMode']=='variable' for m in data['mobs'])}))
