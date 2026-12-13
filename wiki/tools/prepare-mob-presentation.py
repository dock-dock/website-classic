from pathlib import Path
from PIL import Image
import hashlib,json

project=Path(__file__).resolve().parents[1]
website=project.parent
data=json.loads((project/'data/mobs-public.json').read_text(encoding='utf-8'))
inputs=json.loads((project/'data/mob-image-inputs.json').read_text(encoding='utf-8'))
folder=project/'assets/drop-icons'
folder.mkdir(parents=True,exist_ok=True)
portraits={}
items={}
for key,filename in inputs.items():
    if not filename:
        continue
    source=Path(filename)
    if key.startswith('mob:'):
        portraits[key]='../'+source.relative_to(website).as_posix()
        continue
    image=Image.open(source).convert('RGBA')
    bbox=image.getbbox()
    if not bbox:
        continue
    image=image.crop(bbox)
    scale=max(1,min(6,64//image.width,64//image.height))
    if image.width>64 or image.height>64:
        image.thumbnail((64,64),Image.Resampling.NEAREST)
    else:
        image=image.resize((image.width*scale,image.height*scale),Image.Resampling.NEAREST)
    tile=Image.new('RGBA',(72,72))
    tile.alpha_composite(image,((72-image.width)//2,(72-image.height)//2))
    digest=hashlib.sha256(tile.tobytes()).hexdigest()[:20]
    file=folder/(digest+'.webp')
    if not file.is_file():
        tile.save(file,'WEBP',lossless=True,method=4,exact=True)
    items[key]='assets/drop-icons/'+file.name
data['portraits']=portraits
data['dropImages']=items
(project/'data/mobs-public.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
print(json.dumps({'mobPortraits':len(portraits),'largeDropIcons':len(items)}))
