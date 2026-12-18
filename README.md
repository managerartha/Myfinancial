# Sistem Keuangan Artha Safety Indonesia

Aplikasi web keuangan internal: kas & arus kas, perpindahan dana, COA, batch pelatihan, peserta & pembayaran (bukti PDF atau foto), invoice & kuitansi otomatis, piutang, utang vendor, pengajuan dana dengan persetujuan Direktur, persediaan, komisi & referral, fee marketing bulanan, tagihan rutin, RAB, margin, neraca & laba rugi, tutup buku, serta cadangan data.

- **Teknologi:** PHP 8.0+ dan MySQL/MariaDB. Tidak perlu Node.js, Composer, atau terminal.
- **Berkas siap pasang:** `dist/keuangan-artha.zip`
- **Kode sumber:** folder `app/`
- **Prototipe yang disetujui:** `docs/prototipe.html`

---

## Cara memasang di Hostinger

### 1. Siapkan PHP
hPanel → **Websites** → **Manage** → **Advanced → PHP Configuration**
- Pilih **PHP 8.2** (8.1 atau 8.3 juga bisa).
- Di tab **PHP Extensions**, pastikan `pdo_mysql`, `mbstring`, dan `zip` tercentang. Biasanya sudah aktif.

### 2. Buat database
hPanel → **Databases** → **Management**
- Isi nama database, nama pengguna, dan password, lalu klik **Create**.
- Catat ketiganya. Hostinger menambahkan awalan, misalnya `u123456789_keuangan`.

### 3. Upload aplikasi
Disarankan memakai **subdomain**, misalnya `keuangan.domainmu.com`:
hPanel → **Domains → Subdomains**. Foldernya biasanya `public_html/keuangan`.

hPanel → **Files** → **File Manager**:
1. Buka folder tujuan (subdomain atau `public_html`).
2. Klik **Upload** dan pilih `keuangan-artha.zip`.
3. Klik kanan berkas zip → **Extract**, lalu ekstrak ke folder yang sama.
4. Pastikan `index.php`, `api.php`, `install.php`, serta folder `assets`, `lib`, dan `storage` langsung berada di folder tujuan, **bukan** di dalam subfolder lagi.
5. Hapus berkas zip-nya.

### 4. Jalankan instalasi
Buka `https://keuangan.domainmu.com/install.php`, lalu isi:
- data database dari langkah 2 (host biasanya `localhost`),
- nama perusahaan, kota, dan alamat,
- **tanggal mulai pakai sistem** (misalnya `2027-01-01`),
- akun **Direktur** pertama (email dan password).

Klik **Pasang aplikasi**. Tabel database dan akun Direktur dibuat otomatis.

### 5. Amankan
- **Hapus `install.php`** lewat File Manager.
- hPanel → **Security → SSL**: pastikan SSL aktif dan **Force HTTPS** menyala.

### 6. Mulai pakai (masuk sebagai Direktur)
1. **Pengaturan** → isi profil perusahaan: NPWP, rekening untuk invoice.
2. **Kelola Kas** → tambahkan semua kas dan rekening beserta saldo awalnya.
3. **Pengaturan → Saldo awal** → isi modal, utang pajak, dan saldo lain per tanggal mulai.
4. **Neraca & Laba Rugi → Aset Tetap** → isi aset tetap dan akumulasi penyusutan.
5. **Pengguna & Akses** → tambahkan akun General Manager dan Admin Keuangan. Sistem menampilkan password sementara sekali, dan pengguna wajib menggantinya saat login pertama.
6. Setiap pengguna mengisi tanda tangannya di **Pengguna & Akses → Akun saya**.

---

## Memperbarui aplikasi
1. **Unduh cadangan** dulu: Pengaturan → Cadangan data.
2. Upload zip versi baru, lalu ekstrak dan timpa berkas lama.
3. Zip pembaruan **tidak** berisi `config.php` dan isi `storage/`, jadi data dan bukti transfer tidak tertimpa.

## Cadangan data
- Semua data dan bukti PDF tersimpan di hosting: database dan folder `storage/uploads`.
- **Pengaturan → Cadangan data → Unduh cadangan sekarang** menghasilkan satu berkas zip berisi semua data dan bukti. Lakukan minimal sebulan sekali, lalu simpan di tempat lain.
- **Pulihkan dari cadangan** (khusus Direktur) mengganti semua data dengan isi berkas cadangan.
- Pencadangan otomatis ke Google Drive direncanakan di versi berikutnya.

## Hak akses

| | Direktur | General Manager | Admin Keuangan |
|---|:-:|:-:|:-:|
| Lihat saldo kas, arus kas, neraca & laba rugi perusahaan | ✓ | – | ✓ |
| Menu bagian Pelatihan (peserta, referral, batch, margin, RAB, persediaan) | ✓ | ✓ | ✓ |
| Catat transaksi, pembayaran, invoice, kuitansi, utang, komisi | – | – | ✓ |
| Buat batch, daftarkan peserta, simpan template RAB | ✓ | ✓ | ✓ |
| Ajukan dana (GM lewat Kalkulator RAB) | ✓ | ✓ | ✓ |
| Setujui / tolak pengajuan dana (termasuk refund & komisi) | ✓ | – | – |
| Cairkan dana | – | – | ✓ |
| Kelola kas, COA, aset, saldo awal | ✓ | – | ✓ |
| Tagihan rutin (lihat & ajukan bayar) | ✓ | – | ✓ |
| Lihat fee marketing bulanan | ✓ | ✓ | ✓ |
| Atur fee marketing (tarif, target, penerima, centang cair) | ✓ | – | ✓ |
| Tutup buku & buka kunci | ✓ | – | – |
| Kelola pengguna, profil perusahaan, pulihkan cadangan | ✓ | – | – |

Semua aturan ini diperiksa di **server**, bukan hanya disembunyikan di tampilan. Untuk General Manager, server bahkan tidak mengirim data saldo kas, transaksi kantor, aset, saldo awal, dan isi pengajuan dana.

## Kalkulator RAB
- Omzet = target peserta × harga per peserta.
- **PPh 21 narasumber** (default 2,5%) dihitung dari **total honor narasumber**, yaitu baris RAB yang kategorinya bertanda *honor narasumber* (bawaan: Honor instruktur).
- **PPh 23** (default 2%) dihitung dari **omzet**. Keduanya bisa dimatikan dan persentasenya bisa diubah.
- **Profit setelah pajak** = omzet − total biaya − PPh 21 − PPh 23.
- **Fee marketing** = persentase (misalnya 10% atau 15%, atau dikosongkan untuk tanpa fee) × profit setelah pajak.
- **Laba bersih** = profit setelah pajak − fee marketing. Titik impas ikut memperhitungkan pajak.
- **Kategori biaya bisa diatur sendiri** (tambah, ganti nama, hapus) lewat tombol *Kelola kategori*. Kategori bertanda **fasilitas peserta** (modul, kemeja, tumbler, buku undang-undang, dll.) otomatis memakai jumlah peserta sebagai qty; centang "= peserta" juga bisa dinyalakan per baris.
- RAB bisa **disimpan sebagai template** dan dipakai lagi oleh semua pengguna.
- Tombol **Unduh PDF** menyimpan RAB lengkap (kop perusahaan, rincian biaya, pajak, fee, laba bersih, dan tanda tangan penyusun) sebagai berkas PDF.

## Impor transaksi arus kas dari Excel
Menu **Kas → Arus Kas → Impor Excel** (Admin Keuangan). Kolom: Tanggal, Kas, Jenis (Masuk/Keluar/Transfer), Akun (kode COA), Keterangan, Batch (opsional, kode atau kata kunci nama batch), Nominal, Ke Kas (untuk transfer). Sistem menampilkan pratinjau, menolak baris yang kas/akun/batch-nya tidak dikenal atau sudah pernah diimpor, lalu mengimpor sisanya sekaligus. Format contoh bisa diunduh dari tombol **Unduh format**.

## Fee rekom dipotong di invoice
Untuk peserta/klien dari **Alumni** atau **Marketing freelance**, fee rekom bisa dipotong langsung di invoice (kolom *Fee rekom dipotong di invoice* di form Invoice dan di Peserta → Atur harga & invoice). Invoice menampilkan baris potongan, komisi tercatat otomatis berstatus *Dipotong di invoice* (tidak perlu pengajuan), dan biaya komisi tetap masuk laba rugi batch.

## Ringkasan: pelatihan terlaris
Kartu **Pelatihan terlaris** di Ringkasan (Direktur & Admin Keuangan): peringkat jenis pelatihan per tahun berdasarkan pendapatan atau jumlah terjual. Sebelum tanggal mulai diambil dari arsip Kledo, sesudahnya dari batch di sistem. Jenis pelatihan dikenali dari nama produk/batch.

## Arsip Kledo
Menu **Laporan → Arsip Kledo** (Direktur & Admin Keuangan).
- **Data Arsip:** unggah file Buku Besar dari Kledo (Laporan → Buku Besar → semua akun → Ekspor Excel). Boleh beberapa file sekaligus; mengunggah ulang periode yang sama menggantikan datanya.
- **Pemetaan COA:** setiap akun Kledo dipasangkan ke COA sistem (sudah terisi otomatis), plus aturan kata kunci untuk memindahkan transaksi tertentu (mis. Beban Lain-lain yang berisi rokok, bengkel, ongkir).
- **Laba Rugi & Neraca per tahun:** tampilan *Sesuai Kledo (asli)* sama persis dengan laporan Kledo; tampilan *Dirapikan* memakai COA sistem, lengkap dengan rincian penyebab selisih laba.
- **Laba Rugi Gabungan:** bulan sebelum tanggal mulai dari arsip, setelahnya dari sistem baru, dalam satu laporan untuk SPT. Semua laporan bisa diunduh Excel.
- **Cari Transaksi:** cari riwayat lama per nama, nomor invoice, akun, tahun, atau bulan.
- Arsip disimpan di tabel database tersendiri dan ikut tersimpan di **Unduh cadangan**.

## Saldo awal per dokumen
- **Piutang → Impor piutang saldo awal:** tagihan lama yang belum lunas dimasukkan per invoice (tanpa menambah pendapatan), muncul di Piutang dan bisa dilunasi di menu Invoice.
- **Neraca & Laba Rugi → Aset Tetap → Impor aset dari Excel:** banyak aset sekaligus beserta penyusutan per bulan dan akumulasinya.

## Ubah transaksi, dana belum teridentifikasi, hapus batch
- **Arus Kas:** tombol **Ubah** di setiap transaksi yang dicatat manual atau diimpor (bisa ubah tanggal, kas, akun, batch, nominal, keterangan, atau hapus). Perpindahan dana juga bisa diubah atau dihapus. Transaksi otomatis (pembayaran peserta, pencairan pengajuan, pembelian persediaan, pelunasan invoice, bayar utang) diubah dari menunya masing-masing.
- **Dana masuk belum teridentifikasi (akun 2-1501):** buka **Ubah**, lalu **Alihkan ke pembayaran peserta** setelah pengirimnya ketahuan. Kalau bukan dari peserta, cukup ganti akunnya.
- **Hapus batch:** hanya untuk batch yang belum punya peserta, transaksi, utang, pemakaian persediaan, komisi, invoice, atau pengajuan.
- **Pendapatan & piutang:** pendapatan batch reguler hanya dihitung dari peserta yang sudah DP/bayar. Piutang hanya untuk batch yang sudah berjalan. Batch yang belum mulai tidak menampilkan laba rugi.

## Tagihan Rutin
Menu **Dokumen → Tagihan Rutin** (hanya Direktur dan Admin Keuangan).
- Isi nama tagihan, jatuh tempo pertama, pengulangan (bulanan, 3 bulan, 6 bulan, tahunan), mulai diingatkan berapa hari sebelumnya, perkiraan nominal, akun biaya, dan kas.
- Pengingat muncul di **lonceng** mulai H-sekian sampai dibayar. Lewat jatuh tempo ditandai merah.
- Alur bayar: Admin Keuangan klik **Ajukan bayar** → Direktur menyetujui di Pengajuan Dana → Admin Keuangan mencairkan. Setelah cair, periode itu otomatis lunas.
- Contoh: BPJS TK & Kesehatan jatuh tempo tgl 10 setiap bulan; internet tgl 5 setiap bulan; hosting & domain setiap tahun (ingatkan 30 hari sebelumnya).

## Fee Marketing Bulanan
Menu **Pelatihan → Fee Marketing** (Direktur, Admin Keuangan, GM; GM hanya melihat).
- **Batch reguler:** jumlah peserta dari CS × tarif skema (bawaan Kemnaker Rp175.000, BNSP Rp125.000). Hanya bisa cair kalau total peserta batch memenuhi **target minimal** (10, 13, 15, dll.), yang diisi per batch di form batch atau langsung di tabel fee.
- **Batch in-house:** 15% × profit batch (pendapatan − biaya batch), kalau klien dibawa CS.
- Batch masuk ke bulan **tanggal mulainya** (30 Nov – 5 Des dihitung November).
- Centang batch yang fee-nya cair, lalu total dibagi ke penerima sesuai persentase (total boleh kurang dari 100%; sisanya tetap di perusahaan).
- **PPh 21** dipotong otomatis (bawaan 5%, bisa diubah di Pengaturan fee; pastikan tarifnya dengan konsultan pajak). Yang dibayar ke karyawan adalah jumlah bersih; PPh 21 tercatat di *Utang Pajak* untuk disetor.
- **Ajukan pembayaran** membuat pengajuan dana ke Direktur dan mengunci angka bulan itu. Tersedia rekap PDF dan slip PDF per penerima.
- Akun biaya baru: **6-1110 Fee Marketing Karyawan** (ditambahkan otomatis saat Admin/Direktur membuka aplikasi).
- Fee rekom untuk alumni/marketing freelance tetap lewat fitur **Komisi** seperti sebelumnya.

## Cara kerja pembukuan
Setiap kejadian otomatis menjadi jurnal debit/kredit, sehingga neraca dan laba rugi selalu konsisten:
- **Pendaftaran peserta / invoice:** piutang ↔ pendapatan diterima dimuka.
- **Pembayaran:** kas ↔ piutang. PPh 23 masuk *PPh 23 Dibayar Dimuka* saat tagihan lunas.
- **Pendapatan batch** diakui per hari pelatihan. **Biaya batch** (transaksi atau pengajuan berkode batch, pemakaian persediaan, komisi, utang vendor) ikut diakui di hari yang sama.
- **Pembelian persediaan** masuk aset, lalu menjadi biaya saat dipakai batch (harga rata-rata).
- **Pembatalan:** sisa tagihan dibatalkan, refund menjadi *Utang Refund Peserta* sampai dicairkan, dan uang yang hangus menjadi *Pendapatan Pembatalan*.
- **Penyusutan** dihitung otomatis setiap akhir bulan dari daftar aset tetap.
- **Tutup buku:** transaksi bertanggal sampai tanggal kunci ditolak server.

## Struktur folder
```
app/
  index.php        halaman aplikasi
  api.php          semua permintaan data (login, simpan, upload, cadangan)
  install.php      wizard instalasi (hapus setelah dipakai)
  lib/             kode server (tertutup dari akses langsung)
  storage/         bukti transfer, sesi login (tertutup dari akses langsung)
  assets/          tampilan (app.js, app.css, logo, pembaca Excel)
```

## Rencana berikutnya
- Impor data dari Kledo: menunggu contoh berkas ekspor dari Kledo.
- Pencadangan otomatis ke Google Drive.
- Kolom koreksi fiskal untuk SPT Tahunan.

### Arus Kas: kolom saldo & cari akun
- Tabel Arus Kas punya kolom **Saldo** (saldo setelah tiap transaksi). Kalau filter Kas dipilih, yang tampil saldo kas itu; kalau "Semua kas", total saldo semua kas. Saldo dihitung dari semua transaksi kas tersebut, jadi tetap benar walau difilter bulan/akun/kata kunci.
- Pilihan **Akun (COA)** di form catat/ubah transaksi, pengajuan dana, kuitansi, dan tagihan rutin bisa diketik untuk mencari (kode atau nama, mis. "admin bank") atau di-scroll. Panah atas/bawah + Enter untuk memilih.

### Catat transaksi: beberapa baris + lampiran bukti
- Form **+ Catat transaksi** di Arus Kas bisa berisi beberapa baris akun sekaligus (mis. biaya + admin bank). Isi Tanggal, Kas, Jenis, Keterangan, lalu tiap baris: Akun, Deskripsi (opsional), Pelatihan (opsional), Nominal. Klik **+ Tambah baris** untuk baris baru.
- Tiap baris disimpan sebagai transaksi kas sendiri (jurnal tetap per akun), ditandai satu grup.
- **Lampiran bukti bayar**: bisa pilih atau tarik & lepas beberapa file (PDF/JPG/PNG). Lampiran tampil di kolom Keterangan dan bisa dibuka dengan klik. Lampiran juga bisa ditambah/dilepas lewat tombol **Ubah** pada transaksi lama.

### Peserta: nomor urut & pilih banyak · Invoice: lihat/cetak & batalkan pelunasan
- Tabel peserta diurutkan sesuai urutan daftar, kolom **No** berurutan 1, 2, 3, … (nomor di invoice tetap seperti semula; arahkan kursor ke nomor untuk melihatnya).
- Centang peserta (atau centang di judul kolom untuk semua) → **Hapus N peserta** untuk menghapus massal yang salah input. Peserta yang sudah batal/refund, punya komisi, atau pembayarannya di periode yang ditutup tidak ikut terhapus.
- Daftar invoice: tombol **Lihat / cetak** menampilkan invoice yang sudah ada di panel pratinjau, lalu **Cetak / PDF**. Tidak perlu mengisi form lagi.
- Invoice korporat yang terlanjur ditandai lunas: tombol **Batalkan pelunasan** menghapus uang masuk dan kuitansinya, lalu invoice kembali Belum Lunas.
- Kalau ada uang masuk "Pelunasan INV/…" di Arus Kas tetapi invoicenya sudah tidak lunas (mis. pelunasan dibatalkan di versi lama), transaksi itu tidak lagi terkunci "otomatis": klik **Ubah** → **Hapus transaksi**, kuitansinya ikut terhapus.

### Perpindahan dana: ubah dari riwayat
- Di **Perpindahan Dana → Riwayat**, tiap baris punya tombol **Ubah** (di bawah nominal). Bisa ganti tanggal, kas asal, kas tujuan, nominal, keterangan, atau hapus. Saldo kedua kas otomatis menyesuaikan. Periode yang sudah ditutup buku tidak bisa diubah.

### Piutang: hapus tagihan
- Tiap baris di **Piutang** punya tombol **Hapus** di samping **Buka**.
- **Peserta yang belum bayar**: peserta beserta invoicenya dihapus. Kalau sudah ada pembayaran, sistem mengarahkan ke **Batalkan / refund** di halaman peserta supaya kas tetap cocok.
- **Invoice korporat yang belum lunas**: invoicenya dihapus. Untuk tagihan sistem lama (saldo awal), piutang saldo awal ikut berkurang. Tombol nonaktif kalau periode invoice sudah ditutup buku atau invoice punya komisi.
- Kolom Pelatihan untuk tagihan sistem lama sekarang tertulis "Tagihan sistem lama" (sebelumnya "undefined").

### Pengajuan dana: ubah
- Tombol **Ubah** di Daftar pengajuan untuk pengajuan yang belum dicairkan: keperluan, pelatihan, pos biaya, kas, nominal, tanggal butuh, rincian.
- Status **Diajukan**: bisa diubah oleh pemohon, Admin Keuangan, atau Direktur.
- Status **Disetujui**: bisa diubah oleh Admin Keuangan atau Direktur; setelah disimpan status kembali **Diajukan** dan perlu disetujui ulang.
- Pengajuan komisi, refund, dan fee marketing tidak bisa diubah di sini (nominalnya dihitung otomatis). Pengajuan yang sudah dicairkan tidak bisa diubah.
- Pengajuan yang sudah **Dicairkan** tapi salah (mis. seharusnya perpindahan dana): tombol **Batalkan pencairan** (Admin Keuangan / Direktur). Uang keluarnya dihapus dari arus kas dan pengajuannya dihapus. Pilih **Jadikan perpindahan dana** (pilih kas tujuan) kalau uangnya memang sudah ditransfer ke rekening kantor lain, atau **Hapus saja** kalau uang tidak jadi keluar. Tidak berlaku untuk komisi, refund, fee marketing, atau periode yang sudah ditutup buku.
- Form **pengajuan dana** punya rincian beberapa baris (Pos biaya · Keterangan · Nominal, + Tambah baris), total otomatis, catatan, dan lampiran beberapa file (sekarang benar-benar tersimpan). Saat dicairkan, tiap baris jadi transaksi kas sendiri dengan pos biayanya masing-masing (lampiran ikut). Form **Ubah** juga memakai rincian per baris.

### Invoice: ubah & hapus · Kuitansi bermeterai
- Invoice korporat yang belum lunas punya tombol **Ubah** dan **Hapus** di Daftar invoice. **Ubah** membuka data invoice di form kiri (judul berubah jadi "Ubah invoice …"), lalu **Simpan perubahan**. Nomor invoice tetap. Invoice lunas: batalkan pelunasan dulu. Invoice peserta diubah dari halaman peserta (Atur harga & invoice).
- Halaman **Kuitansi**: kuitansi di atas Rp5.000.000 otomatis menampilkan kotak meterai Rp10.000 di samping tanda tangan; centang/hapus centang **Kuitansi bermeterai** untuk mengubahnya per kuitansi, dan pilih **Ditandatangani oleh** (mis. Direktur). Tanda tangan diambil dari Pengguna & Akses. Cetak, tempel meterai, lalu tanda tangan basah melewati meterai.
- Halaman **Invoice** punya pengaturan yang sama: **Invoice bermeterai** (otomatis untuk nominal di atas Rp5.000.000, bisa dicentang/dihapus per invoice) dan **Ditandatangani oleh**. Berlaku untuk pratinjau invoice baru, invoice yang dibuka lewat **Lihat / cetak**, dan saat **Ubah**. Invoice peserta di halaman Peserta mengikuti aturan otomatis di atas Rp5 juta.

### Ringkasan: posisi kas + piutang
- Kartu paling atas di **Ringkasan**: **Total kas & bank** + **Piutang (belum dibayar)** = **Kas + piutang**. Piutang mengikuti halaman Piutang (invoice korporat belum lunas dan peserta batch yang sedang berjalan/selesai). Tagihan peserta batch yang akan datang ditampilkan terpisah dan tidak ikut dijumlah.
