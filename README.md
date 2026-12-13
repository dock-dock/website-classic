# Nexia Classic Website

Source website [Nexia Classic](https://www.nexiaclassic.com/), disalin dari folder kerja `website_nexiaclassic` pada 13 Desember 2026.

## Isi repository

- `index.html`, `main.js`, `style.css`: halaman utama.
- `assets/`: gambar, sprite, ikon, animasi, dan stylesheet website.
- `wiki/`: halaman Wiki, source HTML/JavaScript, data publik, gambar peta, serta tools pembangunnya. Petunjuk rinci ada di [wiki/README.md](wiki/README.md).
- `content/`, `tools/build_public_guides.py`: isi panduan dan pembangunnya.
- `panduan/`, `panduan-pemula/`, `quest/`, `raid/`, `download/`: halaman panduan dan unduhan.
- `robots.txt`, `sitemap.xml`: pengaturan indeks mesin pencari.
- `update_status.sh`: updater status, ranking publik, dan data item untuk server Linux.
- `server_private/`: contoh konfigurasi dan bantuan pemasangan server. Folder ini tidak boleh dipublikasikan di document root.

Repository berisi snapshot source dan aset web yang ada saat ini. Installer game, APK, arsip patch, folder pengujian patch, file backup, serta salinan deployment `website_core/` tidak disertakan. Folder `download/` di sini hanya berisi halaman web.

## Preview lokal

Gunakan Python 3 dari root repository:

```sh
python -m http.server 8080
```

Buka `http://localhost:8080/`. Halaman dan aset utama bisa diperiksa tanpa database game. Tautan eksternal dan fitur server tetap memakai layanan yang dirujuk source saat ini. URL Wiki tanpa ekstensi memerlukan aturan rewrite Nginx; untuk preview Python gunakan `wiki/index.html`, `wiki/maps.html`, dan halaman HTML lainnya.

## Membangun halaman

Panduan publik:

```sh
python tools/build_public_guides.py
```

Wiki:

```sh
python wiki/tools/build.py
```

Kedua proses menggunakan standard library Python. Tools persiapan data tambahan di `wiki/tools/` dapat memerlukan Node.js, Pillow, renderer map, atau source game lokal; lihat README Wiki. Dump database game tidak disertakan.

## Pemasangan

Upload halaman publik dan aset sesuai struktur repository ke document root website. Halaman Wiki yang sudah dibangun ikut disertakan sehingga tidak perlu membangun ulang di VPS untuk menampilkan snapshot ini.

Jangan menaruh `server_private/`, `update_status.sh`, tools pembangun, atau kredensial database di document root publik. Jalankan updater sebagai tugas server sesuai konfigurasi yang sudah digunakan. Buat konfigurasi MySQL lokal dari `server_private/my.cnf.example` dengan hak akses file yang sesuai; contoh tersebut hanya berisi placeholder password.

Menambahkan source ke GitHub tidak memasang perubahan ke VPS dan tidak mengubah deployment website yang sedang berjalan. Repository ini belum mengatur deployment otomatis.
