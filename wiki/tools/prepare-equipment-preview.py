from pathlib import Path
import argparse
import csv
import json
import re

ROOT = Path(__file__).resolve().parents[1] / 'data'
parser = argparse.ArgumentParser(description='Ekspor hanya delapan item publik untuk prototipe Wiki.')
parser.add_argument('sql_file', type=Path)
parser.add_argument('--as-of', required=True, help='Tanggal cuplikan data, misalnya 6 November 2026')
args = parser.parse_args()
SOURCE = args.sql_file
sql = SOURCE.read_text(encoding='utf-8-sig', errors='strict')
schema = sql[sql.index('CREATE TABLE `Items`'):]
schema = schema[:schema.index(';')]
columns = re.findall(r'^\s+`([^`]+)`', schema, re.M)
keys = ['burgundy_shield', 'iga_ninja_sword', 'pure_gold_ring', 'tara_clothes', 'guard_hat', 'thunder_javelin', 'wooden_shield', 'ghost_face_m']
allowed = set(columns) - {'ItmText', 'ItmBuyText', 'ItmCommonScript'}
selected = {}
for line in sql.splitlines():
    if not line.startswith('INSERT INTO `Items` VALUES ('):
        continue
    values = next(csv.reader([line.split('VALUES (', 1)[1][:-2]], quotechar="'", escapechar='\\', skipinitialspace=True))
    assert len(values) == len(columns)
    row = dict(zip(columns, values))
    if row['ItmIdentifier'] not in keys:
        continue
    selected[row['ItmIdentifier']] = {
        key: int(value) if re.fullmatch(r'-?\d+', value) else value
        for key, value in row.items() if key in allowed
    }
assert set(selected) == set(keys)
result = {'asOf': args.as_of, 'keys': keys, 'equipment': selected}
(ROOT / 'equipment-public-data.json').write_text(json.dumps(result, ensure_ascii=False), encoding='utf-8')
print(json.dumps({'equipment': len(selected), 'publicFieldsPerItem': len(allowed)}))
