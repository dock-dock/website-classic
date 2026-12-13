from pathlib import Path
from PIL import Image
import argparse
import csv
import json
import re
import struct

project=Path(__file__).resolve().parents[1]
website=project.parent
parser=argparse.ArgumentParser()
parser.add_argument('--sql',type=Path,required=True)
parser.add_argument('--maps',type=Path,required=True)
args=parser.parse_args()
sql=args.sql.read_text(encoding='utf-8-sig')
def rows(table):
    start=sql.index('CREATE TABLE `'+table+'`')
    columns=re.findall(r'^\s+`([^`]+)`',sql[start:sql.index(';',start)],re.M)
    prefix='INSERT INTO `'+table+'` VALUES ('
    for line in sql.splitlines():
        if not line.startswith(prefix):
            continue
        values=next(csv.reader([line[len(prefix):-2]],quotechar="'",escapechar='\\',skipinitialspace=True))
        assert len(values)==len(columns)
        yield dict(zip(columns,values))

excluded={'ItmText','ItmBuyText','ItmCommonScript'}
items={}
groups={}
for row in rows('Items'):
    key=row['ItmIdentifier']
    if not key:
        continue
    groups.setdefault(key,[]).append({k:int(v) if re.fullmatch(r'-?\d+',v) else v for k,v in row.items() if k not in excluded})
variants={}
for key,values in groups.items():
    if len(values)==1:
        items[key]=values[0]
    else:
        variants[key]=[]
        for row in values:
            variant=key+'@'+str(row['ItmId'])
            variants[key].append(variant)
            items[variant]=row
paths={}
try:
    for row in rows('Paths'):
        paths[row['PthId']]=row.get('PthName') or row.get('PthDescription') or row['PthId']
except ValueError:
    paths={'0':'Semua job','1':'Warrior','2':'Rogue','3':'Mage','4':'Poet'}
paths['0']='Semua job'
(project/'data/items-base.json').write_text(json.dumps({'asOf':'6 November 2026','equipment':items,'variants':variants,'jobNames':paths},ensure_ascii=False),encoding='utf-8')

main=(website/'main.js').read_text(encoding='utf-8-sig')
marker='const spellCatalog = '
start=main.index(marker)+len(marker)
skills,_=json.JSONDecoder().raw_decode(main[start:])
for cls in skills['classes']:
    for path in cls['paths']:
        for spell in path['spells']:
            effect=spell.get('effect',0)
            file=website/'assets/spell-effects'/('effect-'+str(effect)+'.gif')
            spell['preview']='../assets/spell-effects/'+file.name if effect and file.is_file() else None
(project/'data/skills-public.json').write_text(json.dumps(skills,ensure_ascii=False,separators=(',',':')),encoding='utf-8')

existing_atlas=project/'data/maps-public.json'
if existing_atlas.is_file():
    atlas=json.loads(existing_atlas.read_text(encoding='utf-8'))
    if len(atlas.get('maps',[]))>2:
        print(json.dumps({'items':len(items),'skills':'updated','mapAtlas':'preserved','maps':len(atlas['maps'])}))
        print('Gunakan tools/prepare-map-atlas.py untuk memperbarui atlas map lengkap.')
        raise SystemExit(0)

map_rows={int(row['MapId']):row for row in rows('Maps')}
warps=list(rows('Warps'))
warp_source='SQL Warps'
if not warps:
    warp_source='rtkmaps/warps.txt'
    for line in (args.maps.parent/'warps.txt').read_text(encoding='utf-8-sig').splitlines():
        line=line.split('//',1)[0].strip()
        values=re.findall(r'-?\d+',line)
        if len(values)==6:
            warps.append(dict(zip(['SourceMapId','SourceX','SourceY','DestinationMapId','DestinationX','DestinationY'],values)))
maps=[]
for key,map_id,image_name,map_name in [('buya',1001,'buya_1.png','alfi/buya/buya_50_backup.map'),('kugnae',0,'kugnae.png','TK000000.map')]:
    raw=(args.maps/map_name).read_bytes()
    cols,lines=struct.unpack('>HH',raw[:4])
    assert len(raw)==4+cols*lines*6
    image=Image.open(website/'assets/asset_map'/image_name).convert('RGB')
    assert image.width%cols==0 and image.height%lines==0
    cell_x,cell_y=image.width//cols,image.height//lines
    assert cell_x==cell_y==36
    output=project/'assets/maps'/key
    output.mkdir(parents=True,exist_ok=True)
    overview=image.copy()
    overview.thumbnail((1200,1200),Image.Resampling.LANCZOS)
    overview.save(output/'overview.webp','WEBP',quality=88,method=5)
    size=512
    for y in range(0,image.height,size):
        for x in range(0,image.width,size):
            tile=image.crop((x,y,min(x+size,image.width),min(y+size,image.height)))
            tile.save(output/(str(x//size)+'-'+str(y//size)+'.webp'),'WEBP',lossless=True,method=4)
    portals=[]
    for warp in warps:
        if int(warp['SourceMapId'])!=map_id:
            continue
        dest=int(warp['DestinationMapId'])
        description=map_rows.get(dest,{}).get('MapName','')
        if not description or re.search(r'\b(gm|test|tester|admin|jail|penjara)\b',description,re.I):
            continue
        x,y=int(warp['SourceX']),int(warp['SourceY'])
        if 0<=x<cols and 0<=y<lines:
            portals.append({'x':x,'y':y,'mapId':dest,'name':description,'toX':int(warp['DestinationX']),'toY':int(warp['DestinationY'])})
    maps.append({'key':key,'name':map_rows[map_id]['MapName'],'mapId':map_id,'columns':cols,'rows':lines,'width':image.width,'height':image.height,'cell':36,'tile':size,'overview':'assets/maps/'+key+'/overview.webp','tiles':'assets/maps/'+key+'/','original':'../assets/asset_map/'+image_name,'warpSource':warp_source,'portals':portals})
(project/'data/maps-public.json').write_text(json.dumps({'asOf':'6 November 2026','maps':maps},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(json.dumps({'items':len(items),'skills':sum(len(path['spells']) for cls in skills['classes'] for path in cls['paths']),'maps':[{'name':m['name'],'grid':[m['columns'],m['rows']],'pixels':[m['width'],m['height']],'portals':len(m['portals'])} for m in maps]}))
