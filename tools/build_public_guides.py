"""Rebuild the public guides from content/public-guides.json. Standard library only."""
from pathlib import Path
import html,json
BASE=Path(__file__).resolve().parents[1]
ORIGIN='https://nexiaclassic.com'
DATE='2026-12-11'
PAGES=json.loads((BASE/'content/public-guides.json').read_text(encoding='utf-8'))
NAV=[('/','Beranda'),('/panduan/','Panduan'),('/download/','Download'),('/wiki/','Wiki')]

def render(page):
    path='/'+page['path'];title=html.escape(page['title']);heading=html.escape(page['heading'])
    desc=html.escape(page['description'],quote=True)
    nav=''.join(f'<li><a href="{url}"'+(' aria-current="page" class="active"'if url==path else '')+f'>{label}</a></li>'for url,label in NAV)
    toc=''.join(f'<li><a href="#{s["id"]}">{html.escape(s["title"])}</a></li>'for s in page['sections'])
    sections='\n'.join(f'<section aria-labelledby="{s["id"]}"><h2 id="{s["id"]}">{html.escape(s["title"])}</h2>{s["html"]}</section>'for s in page['sections'])
    related=''.join(f'<a href="/{p["path"]}">{html.escape(p["heading"])}</a>'for p in PAGES if p['path']!=page['path'])
    crumbs=[{'@type':'ListItem','position':1,'name':'Nexia Classic','item':ORIGIN+'/'}]
    if page['path']!='panduan/':crumbs.append({'@type':'ListItem','position':2,'name':'Panduan','item':ORIGIN+'/panduan/'})
    crumbs.append({'@type':'ListItem','position':len(crumbs)+1,'name':page['heading'],'item':ORIGIN+path})
    structured=json.dumps({'@context':'https://schema.org','@type':'BreadcrumbList','itemListElement':crumbs},ensure_ascii=False).replace('</','<\\/')
    breadcrumb='<a href="/">Beranda</a><span aria-hidden="true">/</span>'
    if page['path']!='panduan/':breadcrumb+='<a href="/panduan/">Panduan</a><span aria-hidden="true">/</span>'
    breadcrumb+=f'<span aria-current="page">{heading}</span>'
    return f'''<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <title>{title}</title>
  <meta name="description" content="{desc}">
  <link rel="canonical" href="{ORIGIN}{path}">
  <meta property="og:type" content="website">
  <meta property="og:locale" content="id_ID">
  <meta property="og:site_name" content="Nexia Classic">
  <meta property="og:title" content="{title}">
  <meta property="og:description" content="{desc}">
  <meta property="og:url" content="{ORIGIN}{path}">
  <meta property="og:image" content="{ORIGIN}/assets/logo_v1.png">
  <link rel="icon" href="/assets/logo_v1.png" type="image/png">
  <link rel="stylesheet" href="/style.css?v=20261119_minigames_today4">
  <link rel="stylesheet" href="/assets/panduan.css?v=20261211">
  <script type="application/ld+json">{structured}</script>
</head>
<body class="pg-page">
  <a class="pg-skip" href="#isi-panduan">Lewati ke isi panduan</a>
  <div class="wrapper">
    <header>
      <a href="/" class="pg-brand"><img src="/assets/logo_v1.png" width="480" height="240" alt="Nexia Classic — kembali ke beranda"></a>
      <nav class="main-nav" aria-label="Navigasi utama"><ul>{nav}</ul></nav>
    </header>
    <nav class="pg-breadcrumb" aria-label="Jejak halaman">{breadcrumb}</nav>
    <main id="isi-panduan">
      <div class="pg-hero">
        <span class="pg-eyebrow">{html.escape(page['category'])}</span>
        <h1>{heading}</h1>
        <p>{html.escape(page['intro'])}</p>
      </div>
      <div class="pg-layout">
        <article class="pg-article" aria-label="{heading}">{sections}</article>
        <aside class="pg-toc" aria-labelledby="daftar-isi"><h2 id="daftar-isi">Dalam panduan ini</h2><ol>{toc}</ol></aside>
      </div>
      <section class="pg-related" aria-labelledby="panduan-lain"><h2 id="panduan-lain">Lanjutkan petualangan</h2><nav aria-label="Panduan lainnya">{related}</nav></section>
    </main>
    <footer class="pg-footnote">Nexia Classic · Panduan pemain · Diperbarui <time datetime="{DATE}">11 Desember 2026</time><br><a href="/wiki/">Buka Wiki Nexia</a> · <a href="/">Kembali ke beranda</a></footer>
  </div>
</body>
</html>
'''

if __name__=='__main__':
    roots=[BASE]
    if (BASE/'website_core').is_dir():roots.append(BASE/'website_core')
    for root in roots:
        for page in PAGES:
            output=root/page['path']/'index.html'
            output.parent.mkdir(parents=True,exist_ok=True)
            output.write_text(render(page),encoding='utf-8',newline='\n')
    print('Rebuilt public guides and the existing website_core mirror.')
