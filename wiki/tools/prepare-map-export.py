from pathlib import Path
from PIL import Image
from collections import defaultdict,deque
import argparse,json,re,hashlib

parser=argparse.ArgumentParser()
parser.add_argument('mode',choices=['inputs','publish'])
parser.add_argument('--input',type=Path,required=True)
parser.add_argument('--work',type=Path,required=True)
parser.add_argument('--project',type=Path,default=Path(__file__).resolve().parents[1])
args=parser.parse_args()
stage=args.work
project=args.project
data=json.loads(args.input.read_text(encoding='utf-8'))
out=project/'assets/maps/world'
if args.mode=='inputs':
    out.mkdir(parents=True,exist_ok=True)
    (stage/'wiki-maps-render.tsv').write_text('\n'.join(str(m['id'])+'\t'+m['path']+'\t'+str(out/(str(m['id'])+'.png')) for m in data['maps']),encoding='utf-8-sig')
    print('Render inputs:',len(data['maps']))
    raise SystemExit

rendered={int(line.split('\t')[0]) for line in (stage/'wiki-map-render-results.tsv').read_text(encoding='utf-8-sig').splitlines() if '\tok\t' in line}
maps_by_id={row['id']:row for row in data['maps'] if row['id'] in rendered}
raw_warps=defaultdict(list)
for source,x,y,dest,tx,ty in data['warps']:
    if source in maps_by_id and dest in maps_by_id:
        m=maps_by_id[source]
        if 0<=x<m['columns'] and 0<=y<m['rows']:
            raw_warps[source].append({'x':x,'y':y,'mapId':dest,'name':maps_by_id[dest]['name'],'toX':tx,'toY':ty})

def portals_for(mid):
    """One marker for each connected entrance to the same destination.
    Separate entrances to the same room remain separate, rather than disappearing.
    """
    groups=defaultdict(dict)
    for row in raw_warps[mid]:
        groups[row['mapId']][(row['x'],row['y'])]=row
    result=[]
    for dest,points in groups.items():
        pending=set(points)
        while pending:
            seed=min(pending)
            queue=deque([seed])
            pending.remove(seed)
            component=[]
            while queue:
                point=queue.popleft()
                component.append(point)
                for dx,dy in [(0,1),(1,0),(-1,0),(0,-1)]:
                    other=(point[0]+dx,point[1]+dy)
                    if other in pending:
                        pending.remove(other)
                        queue.append(other)
            center_x=sum(p[0] for p in component)/len(component)
            center_y=sum(p[1] for p in component)/len(component)
            chosen=min(component,key=lambda p:((p[0]-center_x)**2+(p[1]-center_y)**2,p))
            result.append(points[chosen])
    return sorted(result,key=lambda row:(row['name'],row['x'],row['y']))

npcs=defaultdict(list)
for row in data['npcs']:
    mid,x,y=int(row['NpcMapId']),int(row['NpcX']),int(row['NpcY'])
    if mid not in maps_by_id or int(row['NpcType'])==5 or int(row.get('NpcState',0))==2 or not row['NpcDescription']:
        continue
    m=maps_by_id[mid]
    if row.get('server')!=m.get('server'):
        continue
    if 0<=x<m['columns'] and 0<=y<m['rows']:
        role='bank' if int(row.get('NpcIsBankNpc',0)) else 'repair' if int(row.get('NpcIsRepairNpc',0)) else 'shop' if int(row.get('NpcIsShopNpc',0)) else 'npc'
        npc={'name':row['NpcDescription'],'x':x,'y':y,'role':role}
        sprite=project.parent/'assets/mobs'/(str(row.get('NpcLook',0))+'_'+str(row.get('NpcLookColor',0))+'.png')
        if int(row.get('NpcIsChar',1))==0 and int(row.get('NpcType',0))==0 and sprite.is_file():
            npc['portrait']='../assets/mobs/'+sprite.name
        npcs[mid].append(npc)

for mid,portals in raw_warps.items():
    for portal in portals:
        portal['destinationNpcs']=sorted({row['name'] for row in npcs[portal['mapId']]})

result=[]
for m in data['maps']:
    mid=m['id']
    if mid not in maps_by_id:
        continue
    filename=str(mid)+'.png'
    with Image.open(out/filename) as image:
        assert image.size==(m['columns']*24,m['rows']*24)
    key='buya' if mid==1001 else 'kugnae' if mid==2000 else 'map-'+str(mid)
    result.append({'key':key,'name':m['name'],'mapId':mid,'columns':m['columns'],'rows':m['rows'],'width':m['columns']*24,'height':m['rows']*24,'cell':24,'tile':512,'overview':'assets/maps/world/'+filename,'tiles':None,'original':'assets/maps/world/'+filename,'warpSource':'rtkmaps/warps.txt','portals':portals_for(mid),'npcs':npcs[mid]})
result.sort(key=lambda m:(0 if m['mapId']==1001 else 1 if m['mapId']==2000 else 2,m['name'].casefold(),m['mapId']))
(project/'data/maps-public.json').write_text(json.dumps({'asOf':'6 November 2026','maps':result},ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(json.dumps({'maps':len(result),'portalsBefore':sum(len(v) for v in raw_warps.values()),'portalMarkers':sum(len(m['portals']) for m in result),'npcs':sum(len(m['npcs']) for m in result),'buyaPortalMarkers':len(result[0]['portals']),'bytes':sum(p.stat().st_size for p in out.glob('*.png'))}))
