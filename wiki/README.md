# Wiki Nexia Classic

Lokasi kerja tetap: `website_nexiaclassic/wiki`. Edit source di folder ini.
Layout website utama dan paket UPLOAD_SEKARANG tidak diubah. Tombol Wiki pada website utama diarahkan ke Wiki baru; main.js memakai cache key baru. Hasil ini masih lokal, belum dipublikasikan ke VPS.

## Halaman

- `index.html`: Jelajah; navigasi Classic gelap dengan bingkai emas.
- `monsters.html`: 657 monster, 75 lokasi, 10 wilayah. Nama item drop membuka `item.html` di tab browser baru. Tab monster tetap menyimpan pilihan wilayah/lokasi/filter.
- `item.html?item=iron_sword`: detail item dari cuplikan SQL, enam tab informasi. Tombol kembali menutup tab detail bila browser mengizinkan; jika tidak, membuka kembali Monster dengan pilihan sebelumnya. Identifier ganda meminta pemilihan varian ID, tidak menebak stat.
- `maps.html`: 954 map publik yang terhubung melalui `rtkmaps/warps.txt`, sesuai ID/MapFile pada database. Pencarian nama/ID, koordinat grid, drag, zoom, minimap, 1.947 penanda pintu, dan 195 posisi NPC. Buya memakai ID 1001; Koguryo aktif memakai ID 2000. Petak pintu bersebelahan menuju map yang sama menjadi satu penanda; pintu terpisah tetap ditampilkan. Hover portal/NPC menunjukkan nama dan koordinat. Titik emas untuk portal, biru untuk NPC. Angka sumbu di bingkai dihapus.
- `skills.html`: 192 entri spell untuk 4 job dan 20 jalur termasuk job dasar. Deskripsi dan syarat mengikuti katalog website yang sudah ada.
- `database.html`: Kreasi dan bahan resep.

Menu Map, Skills dan Guide sudah aktif. Menu Buletin masih berupa penanda.
- `guide.html`: 60 panduan dari papan Panduan pada backup 17 November 2026, pencarian judul/isi, enam kategori, pagination dan tautan per artikel.
  Empat kiriman non-panduan (obrolan/laporan pribadi, tautan lama, jadwal singkat) tidak diterbitkan.
  Isi artikel mengikuti tulisan buletin, termasuk panduan lama dan versi revisinya.
Semua halaman dapat dibuka langsung dari file lokal, tanpa koneksi database/API game.
Font web memerlukan internet; font cadangan tetap tersedia.

## Source dan data

- `src/classic-shell.html`: navigasi, bingkai, tema, dan perpindahan menu.
- `src/nexia-equip-prototype.html`: renderer detail item.
- `src/mob-browser.html`: daftar Monster, lokasi, dan tautan drop.
- `src/map-browser.html`, `src/map-browser.js`, `src/map-math.js`: viewer peta dan konversi koordinat.
- `src/skills-browser.html`: job, subpath, pencarian, detail skill.
- `src/document.html`, `src/item-page.html`: dokumen browser biasa dan halaman detail terpisah.
- `src/nexia-wiki-preview.html`: katalog resep.
- `src/*-assembled.html`: hasil build; jangan diedit langsung.
- `data/items-public.js`: 1.640 definisi item publik, termasuk varian identifier ganda. Hanya dimuat pada halaman detail item.
- `data/mobs-public.json`, `data/maps-public.json`, `data/skills-public.json`: cuplikan publik.
- `assets/maps/world/`: PNG hasil render file .map memakai tile/object dan palet Classic asli. Skala ekspor 24 piksel per petak. Gambar dimuat saat map dipilih, bukan 954 gambar sekaligus; cache gambar map sebelumnya dilepas. Blok WebP dua peta dari percobaan sebelumnya tidak digunakan oleh atlas baru.
- `tools/`: persiapan data dan build.
- `PROJECT_FILES.json`: checksum file project.

Buya: 146 × 156 petak, PNG 3.504 × 3.744 piksel.
Koguryo: 220 × 220 petak, PNG 5.280 × 5.280 piksel.
Koordinat dimulai dari 0. Posisi NPC dibaca dari NPCs0/NPCs1 sesuai MapServer.
Data peta bersifat cuplikan lokal, bukan pembacaan pemain atau posisi live.
Sprite monster memiliki bingkai tersendiri dan memakai PNG statis asli.
188 gambar drop dipotong ke area isi lalu diperbesar nearest-neighbor dalam kotak 72 piksel.

PNG asli, ikon item, dan GIF spell tetap berada di `website_nexiaclassic/assets`.
Pertahankan folder induk ini saat memindahkan Wiki agar tautan relatif tetap bekerja.
Jangan memasukkan dump SQL, password, konfigurasi koneksi, atau data karakter ke Wiki.

## Build

Jalankan `python tools/build.py`. Build hanya memakai standard library Python; tidak memerlukan renderer atau instalasi Codex.
Halaman memakai dokumen HTML biasa, tanpa iframe sandbox, sehingga tautan file lokal dan tab baru berfungsi.

Untuk memperbarui item/map/skill dari sumber lokal:

1. `python tools/prepare-wiki-pages.py --sql "PATH/classic.sql" --maps "PATH/rtkmaps/Accepted"` (memerlukan Pillow).
2. `node tools/prepare-item-pages.cjs`.
3. `python tools/build.py`.

Parser hanya mengambil tabel item/path/map/warp yang dibutuhkan; tidak menghubungi server.
Data skill dibaca dari `website_nexiaclassic/main.js`. Pengubahan source website utama tidak dilakukan oleh tool.

Untuk memperbarui Monster:

1. `node tools/prepare-mobs.cjs`.
2. `python tools/prepare-mob-thumbnails.py --sql "PATH/classic.sql"`.
3. `python tools/build.py`.

Thumbnail monster statis. Jumlah item drop yang dapat dipastikan ditambahkan dari source lokal; persentase tidak dipublikasikan. Data cuplikan SQL: 6 November 2026.

## Mengekspor ulang atlas map lengkap

Pada Windows, jalankan:

`python tools/prepare-map-atlas.py --sql "PATH/classic.sql" --maps "PATH/rtkmaps/Accepted" --renderer "PATH/MapToPngClassic.exe" --assets "PATH/data/client"`

Lalu jalankan `python tools/build.py`.
Tool memakai source `RenderWikiMaps.cs` dengan renderer MapToPngClassic yang sudah ada. Compiler .NET Framework diperlukan untuk ekspor; browser dan hosting tidak memerlukannya.
Peta/aset yang checksum-nya berubah dirender ulang. Map tidak diambil dari warps.txt saja: file itu menentukan koneksi; tabel Maps menentukan file .map dan nama; aset client menentukan gambarnya.
Tool `prepare-wiki-pages.py` mempertahankan atlas lengkap yang sudah tersedia agar pembaruan item/skill tidak mengembalikannya menjadi dua map.

## Daftar wilayah di depan

Halaman depan Map menampilkan hanya Buya, Kugnae, Hutan Belantara, Nagnang, Kaming, Mistik Nexia, Mistik Nexia II, dan Artic Land. Artic Land memakai map utama Desa Kutub. Pilihan diatur pada daftar `featured` dalam `src/map-browser.js`.
ID tetap dipakai secara internal untuk menghubungkan data; tidak ditampilkan pada kartu, judul, tooltip, atau informasi portal.
Map ruangan lainnya tetap tersedia di atlas. Klik portal, pilih Lihat Map, lalu gunakan Kembali untuk menelusuri map sebelumnya dengan posisi dan zoom yang dipertahankan.

## Tombol Wiki pada website utama

Tautan sidebar Wiki Mobs & Drop membuka `wiki/index.html?view=explore`. Layout homepage tetap sama. Handler panel Wiki lama hanya diaktifkan untuk link legacy `href="#"`, sehingga tidak mencegat tautan ke Wiki baru. Saat publikasi, sertakan index.html, main.js, folder wiki, dan aset website induk yang dirujuk.

## Portal Lua dan stat monster

Jalur Utara ditambahkan sebagai wilayah depan kesembilan.
`tools/prepare-wiki-gameplay.py --lua "PATH/rtklua/Accepted"` menambahkan 24 pemicu pintu Mistik dari `mythic_cave.lua`/`mythic_cave2.lua`. Pilihan normal/PK ditampilkan sesuai script. Empat pintu Mistik II yang blok tujuannya masih dikomentari ditandai belum dibuka. Jalur normal Naga I yang sedang ditutup tidak diperlakukan sebagai jalur publik aktif.
Tool memvalidasi koordinat terhadap Lua dan .map sebelum memperbarui data. Tidak mengeksekusi Lua server atau mengubah script game.
Atlas map lengkap memanggil persiapan gameplay otomatis bila source Lua tersedia. Saat memperbarui thumbnail mob, sertakan `--lua "PATH/rtklua/Accepted"` agar aturan gameplay disiapkan lagi.

HP normal ditampilkan sebagai dua rentang sesuai global spawn: penurunan 5–10%, atau kenaikan 15–30%, dengan pembulatan sesuai Lua. Script dengan override konstan menampilkan nilai tetap; yang bergantung area/kondisi ditandai bervariasi. Ini analisis statis source lokal, bukan nilai live setiap mob. Logika Lua yang belum dapat dipastikan tidak dipresentasikan sebagai nilai akhir pasti.
EXP contoh dihitung untuk solo level 99, rate 1×, tanpa bonus: ceil(experience × 0.65), sesuai pengurangan 35% pada exp.lua. Angka bukan janji hadiah aktual; level, party, event, scroll, dan rate server memengaruhi hasil. Override EXP yang ditemukan di script ditandai bervariasi.
Sprite mob dipasang sebagai background contain dengan inset pada bingkai sehingga ukuran intrinsic gambar tidak mendorong layout atau terpotong. NPC memakai warna biru, potret bila data tersedia, dan ikon peran sebagai fallback. Nama mob berwarna hangat, skill lavender, item emas.

## Titik NPC, klik dua kali portal, dan Padang Nan Luas

Penanda NPC di canvas tetap titik biru polos. Potret atau ikon peran hanya muncul pada tooltip hover; tidak dicat di atas peta.
Portal biasa dapat dibuka dengan double-click pada canvas atau tombol Lihat Peta. Klik tunggal tetap membuka pilihan. Double-click pada NPC atau area kosong tidak berpindah map. Portal Lua dengan tepat satu jalur aktif langsung membuka jalur itu; bila ada beberapa pilihan (misalnya normal/PK), menu pilihan tetap ditampilkan agar tidak memilih jalur secara diam-diam.
Popup portal biasa ditempatkan di samping/atas/bawah titik, sehingga tidak menutupi titik saat klik kedua.
Padang Nan Luas ditambahkan pada daftar depan lewat map pertama; ruang-ruang berikutnya tetap ditelusuri melalui portal. ID tetap tidak ditampilkan.


## Pembaruan 14 November 2026

Menu aktif menggunakan URL `/wiki/`, `/wiki/map`, `/wiki/skills`, `/wiki/item`,
`/wiki/monster`, dan `/wiki/kreasi`. Browser lokal file:// tetap didukung.
Konfigurasi Nginx untuk URL ini berada di `../server_private/PASANG_URL_WIKI.sh`;
jalankan di VPS satu kali setelah mengunggah HTML. Jangan meletakkan server_private di web root.

Kreasi memiliki filter job dasar dan kategori Aksesori tersendiri. Daftar diurutkan
menurut job, jenis item, lalu abjad. Stat memakai renderer item yang sama dengan
halaman detail, sedangkan sumber menampilkan Kreasi atau Drop sesuai data yang tercatat.
Klik hasil atau bahan membuka detail item di tab baru; tautan kembali menyimpan filter.
Source interaksi: `src/recipe-browser.js`; penggabungan stat/sumber dilakukan saat build.

Panduan upload manual: `../UPDATE_WIKI_BACA_DULU.txt`. Perubahan ini hanya memerlukan
enam HTML Wiki, bukan pengunggahan ulang seluruh gambar. Arsip RAR/ZIP lama belum dibangun ulang.


## Wilayah Jepang

Menu Map menampilkan Kota Jepang dan panel 20 kawasan: kota, pelabuhan, pantai
barat/timur, hutan, Istana Naga, Kamar Raja Naga, dan delapan gua. Portal tetap
mengikuti warps.txt. Panel kawasan hanya tampil ketika membuka peta Jepang.

Menu Monster memiliki 43 monster Jepang dalam 18 pilihan lokasi, termasuk
30 monster Istana Naga dan delapan boss. Penempatan mengikuti pemanggilan
handleSpawn/bossSpawn aktif pada NPCs/mobSpawnHandler.lua classic_22_10_2026.
Stat monster tambahan berasal dari cuplikan SQL lokal 12 November 2026;
stat/drop 627 monster lama tetap dipertahankan. Sumber EXP server tidak dibawa
ke HTML publik. Drop yang belum tercatat tetap ditampilkan sebagai belum tercatat.

Lima portrait warna tambahan berada di assets/mobs/japan. Gambar statis memakai
frame dan palet asli client, termasuk offset warna Classic; tidak memakai animasi kedip.
Data runtime tersemat di HTML saat build; cukup unggah HTML dan lima gambar baru.

Kelima ruang Iga Ninja tersedia sendiri di Map dan Monster: Roh, Botol, Iblis, Bunga, dan Buas. Markas Iga Ninja tetap menjadi ringkasan semua ruangan.


## Pembaruan ikon dan detail monster — 15 November 2026

Ikon Kreasi sekarang dibatasi di dalam frame dengan object-fit contain; ukuran
daftar 44 piksel dan portrait resep 82 × 88 piksel. Bahan memakai frame 36 × 40.
Seluruh bentuk item tetap terlihat, termasuk tombak, tameng, sarung tangan, dan botol tinggi.
Detail item mandiri menggunakan pembatas gambar yang sama.

Monster memiliki ringkasan HP/EXP, interval spawn, area yang dapat diklik menuju
peta, serta jumlah item drop. HP/EXP tetap memakai angka Perkiraan
dan tidak menampilkan rumus server. Persentase drop tidak ditampilkan atau disertakan dalam data publik.
Quest tertentu dan jumlah yang belum tersedia diberi keterangan.

Data jumlah drop tersedia dari source lokal dan area spawn untuk 543 monster.
Rubah Perak: Bulu Rubah Perak, Hutan Jepang 1–4,
interval 7 menit. Timer adalah interval acuan, bukan countdown spawn live.
Boss yang bergantung kondisi area tidak memakai waktu respawn buatan.

Data tambahan: data/mob-details-public.json. Untuk memperbarui:
python tools/prepare-mob-details.py --lua "PATH/rtklua/Accepted" --sql "PATH/classic.sql"
python tools/build.py

Exporter membaca literal data dan cuplikan SQL secara offline, tidak menjalankan
Lua server dan tidak menghubungkan web ke database. Hanya metadata publik yang
digabungkan ke HTML saat build. Perubahan ini cukup mengunggah enam HTML Wiki
ke /var/www/html/wiki/; gambar lama dan data/items-public.js tidak berubah.

Validasi browser: 47 resep, 616 pemeriksaan gambar pada lebar 1440/820/390/360,
tautan item ke tab baru, tautan area ke peta, dan tidak ada error JavaScript.
Website utama tidak berubah pada pembaruan ini. Belum dipublikasikan ke VPS.


### Koreksi boss Mistik — 15 November 2026

Label Boss sekarang juga mengikuti pemanggilan bossSpawn aktif dari
NPCs/mobSpawnHandler.lua, termasuk argumen ID tunggal maupun tabel ID.
Flag database lama yang bernilai 0 tidak lagi menyembunyikan boss Lua.
Filter Boss menampilkan 12 Mistik, 12 Mistik PK, dan 24 Mistik II.
Kategori Goa Naga dan Goa Naga PK ditambahkan; Mukryong dan Gamryong
terhubung ke arena masing-masing. Keanggotaan monster di gua-gua tersebut
dicocokkan kembali dengan handleSpawn/bossSpawn aktif, bukan daftar lama
yang mencampur sejumlah monster Mistik II ke kategori PK.

Data dasar tidak diubah; overlay kategori dan label Boss tersimpan pada
data/mob-details-public.json dan diterapkan tools/build.py. Source spawn
game dan database server tidak diubah. Interval boss yang bergantung
kondisi area tetap diberi keterangan, bukan diisi angka respawn buatan.
Seluruh 48 boss diperiksa di browser; peluang drop tetap tidak dipublikasikan.
Untuk pemasangan di VPS tetap cukup mengganti enam HTML Wiki.

## Memperbarui Guide

Jalankan lokal, lalu build ulang:

```text
python tools/prepare-guides.py --sql "PATH/backup.sql" --output data/guides-public.json
python tools/build.py
```

Tool hanya membaca BoardNames dan Boards dari dump lokal serta mengekspor papan guide yang tidak dibatasi GM. Kolom karakter/account ID, mail, papan pribadi dan dump SQL tidak dimasukkan ke hasil web. Website tidak menghubungi database. URL Guide: /wiki/guide?artikel=nama-panduan.
