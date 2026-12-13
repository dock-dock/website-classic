from pathlib import Path
import argparse,csv,json,re,struct
parser=argparse.ArgumentParser()
parser.add_argument('--sql',type=Path,required=True)
parser.add_argument('--map-root',type=Path,required=True)
parser.add_argument('--output',type=Path,required=True)
args=parser.parse_args()
sql=args.sql.read_text(encoding='utf-8-sig')
root=args.map_root
def rows(table):
    start=sql.index('CREATE TABLE `'+table+'`')
    columns=re.findall(r'^\s+`([^`]+)`',sql[start:sql.index(';',start)],re.M)
    prefix='INSERT INTO `'+table+'` VALUES ('
    for line in sql.splitlines():
        if line.startswith(prefix):
            yield dict(zip(columns,next(csv.reader([line[len(prefix):-2]],quotechar="'",escapechar='\\',skipinitialspace=True))))
maps={int(row['MapId']):row for row in rows('Maps')}
warps=[]
for line in (root/'warps.txt').read_text(encoding='utf-8-sig').splitlines():
    line=line.split('//',1)[0].strip()
    nums=re.findall(r'-?\d+',line)
    if len(nums)==6:
        warps.append(list(map(int,nums)))
linked=set(w[0] for w in warps)|set(w[3] for w in warps)
available=[]
missing=[]
for mid,row in maps.items():
    if mid == 108 or (mid != 660 and (mid not in linked or re.search(r'\b(gm|test|tester|admin|jail|penjara)\b',row['MapName'],re.I))):
        continue
    rel=row['MapFile'].replace('\\','/').lstrip('/')
    candidates=[root/'Accepted'/rel,root/rel,root/'Accepted'/rel.lower()]
    file=next((p for p in candidates if p.is_file()),None)
    if not file:
        missing.append({'id':mid,'name':row['MapName'],'file':rel})
        continue
    raw=file.read_bytes();w,h=struct.unpack('>HH',raw[:4])
    if len(raw)==4+w*h*6:
        available.append({'id':mid,'name':row['MapName'],'path':str(file),'columns':w,'rows':h,'server':int(row['MapServer'])})
npcs=[]
for server in [0,1]:
    for row in rows('NPCs'+str(server)):
        npcs.append({**{k:row[k] for k in ['NpcId','NpcDescription','NpcType','NpcMapId','NpcX','NpcY','NpcState','NpcLook','NpcLookColor','NpcIsChar','NpcIsShopNpc','NpcIsBankNpc','NpcIsRepairNpc']},'server':server})
report={'maps':available,'warps':warps,'npcs':npcs,'missing':missing}
args.output.write_text(json.dumps(report,ensure_ascii=False),encoding='utf-8')
print(json.dumps({'mapRows':len(maps),'warps':len(warps),'linkedMapIds':len(linked),'available':len(available),'missing':len(missing),'sample':available[:8],'largest':sorted(available,key=lambda m:m['columns']*m['rows'],reverse=True)[:3]},ensure_ascii=False))
