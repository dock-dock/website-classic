# Nexia Classic — Website Live

Salinan berkas yang terpasang di [nexiaclassic.com](https://nexiaclassic.com/), diambil dari `/var/www/html/` melalui SFTP pada 13 Desember 2026. Berkas dicocokkan dengan checksum SHA-256 dari VPS. HTML, CSS, JavaScript, dan halaman Wiki juga dibandingkan dengan respons HTTPS situs live.

## Struktur website

```text
assets/
wiki/
creations.json
enexia_sprites.js
googled21725c4e973ac33.html
index.html
items_db.json
items_map.json
main.js
mobs_db.json
robots.txt
sitemap.xml
status.json
style.css
wiki_data.js
```

Struktur di atas mengikuti folder live. README dan file konfigurasi Git hanya dokumentasi repository.

Halaman panduan tambahan, folder `website_core`, paket client/installer, script administrasi server, serta source/tools build lokal yang tidak terpasang di VPS tidak disertakan. Backup `.bak` juga dikecualikan. Versi lokal sebelumnya tetap tersimpan pada riwayat Git.

## Preview lokal

Dari root repository, jalankan Python 3:

```sh
python -m http.server 8080
```

Buka `http://localhost:8080/`. Untuk halaman Wiki pada server preview sederhana gunakan `wiki/index.html`, `wiki/maps.html`, `wiki/monsters.html`, dan halaman `.html` lainnya. URL Wiki tanpa ekstensi pada website live menggunakan konfigurasi rewrite server yang tidak berada di document root ini.

## Mengubah dan memasang

File halaman utama adalah `index.html`, `style.css`, dan `main.js`. Folder `wiki/` berisi HTML, data, dan aset yang benar-benar terpasang pada versi live; tidak perlu menjalankan tools build lokal untuk memakai snapshot ini.

Untuk pemasangan manual, gunakan dua folder dan file publik pada struktur di atas. Jangan upload folder `.git`, file konfigurasi Git, atau README ke document root.

`status.json`, `items_db.json`, `creations.json`, dan `mobs_db.json` merupakan snapshot data saat pengambilan, bukan koneksi langsung ke database game. Pembaruan data di VPS tetap mengikuti updater server yang sudah ada di luar repository ini.

Repository ini tidak mengatur deployment otomatis. Pembaruan GitHub tidak mengubah file pada VPS.
