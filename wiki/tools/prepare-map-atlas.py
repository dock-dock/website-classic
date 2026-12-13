"""Export public linked maps using the existing Classic map renderer on Windows."""
from pathlib import Path
import argparse,hashlib,json,subprocess,sys,tempfile

tools=Path(__file__).resolve().parent
project=tools.parent
parser=argparse.ArgumentParser()
parser.add_argument('--sql',type=Path,required=True)
parser.add_argument('--maps',type=Path,required=True,help='rtkmaps/Accepted')
parser.add_argument('--renderer',type=Path,required=True,help='MapToPngClassic.exe')
parser.add_argument('--assets',type=Path,required=True,help='Folder Tile.dat / MapExt.dat')
parser.add_argument('--compiler',type=Path,default=Path(r'C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe'))
args=parser.parse_args()

def run(*command):
    subprocess.run([str(part) for part in command],check=True)

def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()

asset_files=[args.renderer]
if args.assets.is_file():
    asset_files.append(args.assets)
else:
    asset_files.extend(sorted(args.assets.glob('*.dat')))
for candidate in [args.assets.parent/'MapExt.dat',args.assets/'MapExt.dat']:
    if candidate.is_file() and candidate not in asset_files:
        asset_files.append(candidate)
signature=hashlib.sha256(''.join(digest(file) for file in asset_files).encode()).hexdigest()
cache_file=project/'data/maps-render-cache.json'
cache=json.loads(cache_file.read_text(encoding='utf-8')) if cache_file.is_file() else {}
with tempfile.TemporaryDirectory(prefix='nexia-wiki-map-export-') as directory:
    work=Path(directory)
    input_file=work/'wiki-map-expansion-input.json'
    run(sys.executable,tools/'prepare-map-inputs.py','--sql',args.sql,'--map-root',args.maps.parent,'--output',input_file)
    run(sys.executable,tools/'prepare-map-export.py','inputs','--input',input_file,'--work',work)
    inputs=json.loads(input_file.read_text(encoding='utf-8'))
    fingerprints={str(row['id']):digest(Path(row['path'])) for row in inputs['maps']}
    listing=work/'wiki-maps-render.tsv'
    lines=[]
    for line in listing.read_text(encoding='utf-8-sig').splitlines():
        row=line.split('\t')
        stale=cache.get('assets')!=signature or cache.get('maps',{}).get(row[0])!=fingerprints[row[0]]
        lines.append(line+'\t'+str(int(stale)))
    listing.write_text('\n'.join(lines),encoding='utf-8-sig')
    program=work/'RenderWikiMaps.exe'
    run(args.compiler,'/nologo','/reference:System.Drawing.dll','/out:'+str(program),tools/'RenderWikiMaps.cs')
    run(program,args.renderer,args.assets,listing,work/'wiki-map-render-results.tsv')
    run(sys.executable,tools/'prepare-map-export.py','publish','--input',input_file,'--work',work)
    lua_root=args.maps.parent.parent/'rtklua/Accepted'
    if lua_root.is_dir() and (tools/'prepare-wiki-gameplay.py').is_file():
        run(sys.executable,tools/'prepare-wiki-gameplay.py','--lua',lua_root)
    cache_file.write_text(json.dumps({'assets':signature,'maps':fingerprints},separators=(',',':')),encoding='utf-8')
