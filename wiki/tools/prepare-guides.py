from pathlib import Path
import argparse
import json
import re
import unicodedata

def values(raw):
    result = []
    i = 0
    escapes = {'n':'\n', 'r':'\r', 't':'\t', '0':'\0', 'Z':'\x1a'}
    while i < len(raw):
        while i < len(raw) and raw[i].isspace():
            i += 1
        if raw[i] == "'":
            i += 1
            text = []
            while i < len(raw):
                char = raw[i]
                i += 1
                if char == '\\':
                    char = raw[i]
                    i += 1
                    text.append(escapes.get(char, char))
                elif char == "'":
                    if i < len(raw) and raw[i] == "'":
                        text.append("'")
                        i += 1
                    else:
                        break
                else:
                    text.append(char)
            result.append(''.join(text))
        else:
            end = raw.find(',', i)
            if end < 0:
                end = len(raw)
            result.append(raw[i:end].strip())
            i = end
        while i < len(raw) and raw[i].isspace():
            i += 1
        if i < len(raw):
            assert raw[i] == ',', 'Unexpected SQL value separator'
            i += 1
    return result

def export(dump):
    columns = {}
    active = None
    guides = []
    board = None
    with dump.open(encoding='utf-8-sig') as stream:
        for line in stream:
            match = re.match(r'CREATE TABLE `(BoardNames|Boards)`', line)
            if match:
                active = match[1]
                columns[active] = []
            elif active:
                col = re.match(r'\s+`([^`]+)`', line)
                if col:
                    columns[active].append(col[1])
                if line.startswith(')'):
                    active = None
            match = re.match(r'INSERT INTO `(BoardNames|Boards)` VALUES \((.*)\);\s*$', line)
            if not match:
                continue
            table, raw = match.groups()
            row_values = values(raw)
            assert len(row_values) == len(columns[table])
            row = dict(zip(columns[table], row_values))
            if table == 'BoardNames' and row['BnmIdentifier'] == 'guide':
                assert row['BnmGMLevel'] == '0', 'Do not export private boards'
                board = row['BnmId']
            elif table == 'Boards' and board is not None and row['BrdBnmId'] == board:
                guides.append(row)
    assert board is not None and guides, 'Panduan board not found'
    skip = {'Website Guide Nexia Classic', 'Hati2 Nick Skai , Kuro , Vilina',
            'JAwab SI PHAIPOO NE', 'Event Idul Adha Ni Jam2nya'}
    categories = [
        {'key':'quest','name':'Quest & Petualangan','icon':'🧭'},
        {'key':'job','name':'Job & Skill','icon':'✨'},
        {'key':'mistik','name':'Mistik & Monster','icon':'🐉'},
        {'key':'equipment','name':'Kreasi & Perlengkapan','icon':'⚒️'},
        {'key':'seasonal','name':'Event & Musiman','icon':'🏮'},
        {'key':'world','name':'Dunia & Informasi','icon':'🗺️'},
    ]
    articles = []
    chronology = {}
    slugs = set()
    for row in guides:
        title = row['BrdTopic'].strip()
        if title in skip:
            continue
        lower = title.lower()
        category = 'quest'
        if any(word in lower for word in ('warrior','rogue','mage','poet','grade','supath','sol','fist of god','blessed')):
            category = 'job'
        elif any(word in lower for word in ('kapak','kwan','pedang','tameng','sarung','amber','cloth','ramuan')):
            category = 'equipment'
        elif any(word in lower for word in ('mistik','mitik','mythic','monster')):
            category = 'mistik'
        elif any(word in lower for word in ('ramadhan','tahun baru')):
            category = 'seasonal'
        elif 'totem' in lower:
            category = 'world'
        slug = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', lower).encode('ascii','ignore').decode()).strip('-') or 'panduan'
        base = slug
        number = 2
        while slug in slugs:
            slug = f'{base}-{number}'
            number += 1
        slugs.add(slug)
        body = row['BrdPost'].replace('\r\n','\n').replace('\r','\n').strip()
        body = re.sub(r'[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]', '', body)
        articles.append({'slug':slug, 'title':title, 'author':row['BrdChaName'],
                         'category':category, 'body':body})
        chronology[slug] = int(row['BrdId'])
    # Tetapkan slug dahulu agar tautan lama tetap menunjuk artikel yang sama.
    articles.sort(key=lambda article:chronology[article['slug']], reverse=True)
    return {'source':'Panduan di buletin dalam game', 'snapshot':'17 November 2026',
            'categories':categories, 'articles':articles}

if __name__ == '__main__':
    parser = argparse.ArgumentParser(description='Export only public Panduan posts from a local SQL snapshot; no database connection.')
    parser.add_argument('--sql', type=Path, required=True)
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    data = export(args.sql)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding='utf-8')
    print('Exported', len(data['articles']), 'Panduan articles; no account IDs, SQL or private boards included.')
