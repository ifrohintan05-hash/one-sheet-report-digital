# One Sheet Report Digital — PT Maximus Indo Asia

Laporan mingguan mentoring OJT untuk **Apprentice** dan **MT**, menggantikan
Word yang di-print lalu dikumpulkan. Web ini dibuat terpisah dari web OSM
MATADOR, khusus untuk One Sheet Report.

**Developer / owner repo ini: Ifroh Intan Sepulau** (Tuan Putri) — MT OJT
Batch 3, Dept. HRGA, Head Office, PT Maximus Indo Asia.

## Isi web

- **Tab Laporan** — lembar One Sheet mingguan dalam format kertas: header
  identitas (Nama, Batch, Posisi, Lokasi), tabel Tanggal–Kegiatan–Hasil,
  Kendala, Catatan Mentor (di bawah Kendala), dan tanda tangan Dibuat oleh /
  Mentor / Diketahui oleh.
- **Perminggu, Senin–Minggu** — satu laporan untuk satu minggu. Sabtu dan
  Minggu bisa diisi juga (anak cabang kadang masih berkegiatan di hari itu).
  Navigasi antar-minggu, pemilih tanggal kegiatan dikunci Senin–Minggu minggu
  itu, lembar dan Tampilan Cetak menampilkan 5 baris Senin–Jumat (hari
  kosong tampil `—`); baris Sabtu/Minggu hanya tampil kalau diisi. Tombol **Tandai Selesai** (simpan permanen, kunci
  total) aktif bila hari wajib sudah terisi semua; Sabtu–Minggu opsional dan
  tidak menggantikan hari wajib. Hari Senin–Jumat yang libur (tanggal merah/
  cuti bersama) bisa ditandai manual lewat tombol **Tandai Libur** per hari di
  kartu Hari Libur: hari itu tidak wajib, tampil "Libur" di lembar, tetap bisa
  diisi kalau ternyata masuk, dan bisa dibatalkan dengan **Batalkan Libur**.
- **Kegiatan** bisa ditambah, diubah, dan dihapus per hari. Isi kolom Hasil
  singkat saja, seperti contoh asli 23–24 Nov — bukan bullet panjang.
- **Alur persetujuan** — Draf → Menunggu Persetujuan → Disetujui / Perlu
  Revisi. Di Persetujuan Mentor ada textarea **Catatan Mentor** + tombol
  Simpan Catatan Mentor; catatan ikut tersimpan saat mentor memilih Setujui
  Laporan atau Minta Revisi, tampil di status Disetujui/Perlu Revisi, dan
  tanggal persetujuan tercetak di lembar.
- **Tab Rekap** — ringkasan semua minggu + status untuk HRGA/Training, dengan
  penanda **ada catatan mentor** bila mentor menulis catatan.
- **Tab Profil** — identitas pelapor. Untuk pengguna baru profil masih
  kosong, hanya Batch 3 yang terisi; tiap anak mengisi nama, posisi, lokasi,
  dan mentornya sendiri. Bisa diubah kapan saja.
- **Tampilan Cetak** — hanya mencetak lembarnya saja. Di browser pilih
  Print → Save as PDF untuk mendapatkan versi PDF / hardcopy.
- **Mode offline** — semua data tersimpan dulu di perangkat (localStorage),
  jadi anak-anak Apprentice di site yang susah sinyal tetap bisa mengisi
  tanpa data/sinyal. Indikator Online/Offline di atas halaman menunjukkan
  status koneksi dan jumlah perubahan yang belum dibagikan. Isian tidak hilang
  walau halaman ditutup atau HP direstart. Halaman perlu dibuka sekali saat
  ada sinyal supaya data awal termuat di perangkat.
- **Rencana Minggu Depan TIDAK ada** — sudah dihapus atas permintaan user.

## Cara berbagi laporan (penting)

Versi standalone di GitHub ini **menyimpan data per perangkat**
(localStorage), bukan di server bersama. Jadi:

- Untuk membagikan laporan ke mentor/HRGA, gunakan **Tampilan Cetak →
  Save as PDF**, atau di tab Rekap gunakan **Ekspor JSON** (semua laporan)
  lalu kirim file JSON-nya; penerima memakai **Impor JSON** di Rekap untuk
  membukanya di perangkatnya.
- Penghitung "perubahan belum dibagikan" di atas halaman menunjukkan berapa
  perubahan yang belum diekspor/dibagikan; tombol **Tandai Sudah Dibagikan**
  mengatur ulangnya setelah laporan dibagikan.

Kalau nanti dibutuhkan server bersama (mentor/HRGA melihat laporan langsung
tanpa kirim file), langkah berikutnya adalah menambahkan backend/database
bersama, misalnya Firebase/Firestore seperti yang dipakai web OSM.

## Cara pakai (tanpa instalasi)

Buka `index.html` langsung di browser, atau buka link hasil deploy
Cloudflare Pages di bawah. Tidak ada build step dan tidak ada dependensi.

1. Isi **Profil** dulu (pengguna baru: hanya Batch 3 yang terisi, sisanya isi sendiri).
2. Di **Laporan**, pilih minggu, tambah kegiatan per hari Senin–Minggu
   (Sabtu–Minggu bila ada kegiatan),
   isi Kendala bila ada.
3. Kegiatan tersimpan otomatis di perangkat. Untuk membagikan laporan
   ke mentor, gunakan **Ekspor JSON** di Rekap atau **Tampilan Cetak**
   untuk PDF/hardcopy (tombol Kirim ke Mentor sudah dihapus).
4. **Tampilan Cetak** untuk PDF/hardcopy; **Rekap** untuk melihat semua
   minggu dan mengekspor JSON.

## Cara deploy ke Cloudflare Pages

1. Buat repo ini di GitHub (nama `one-sheet-report-digital`, private).
2. Di Cloudflare Dashboard → Workers & Pages → Create → Pages →
   Connect to Git → pilih repo ini.
3. Framework preset: **None** (static). Build command: kosong.
   Output directory: `/` (root).
4. Deploy. Link hasilnya (mis. `https://one-sheet-report-digital.pages.dev`)
   dibagikan ke anak-anak Apprentice dan MT.

## Cara edit sendiri (untuk developer)

| Mau mengubah apa | File yang diubah |
|---|---|
| Tampilan / warna / layout / tampilan cetak | `styles.css` |
| Teks, label, struktur halaman, tab | `index.html` |
| Aturan minggu Senin–Minggu, alur persetujuan, simpan data, offline, ekspor/impor JSON | `app.js` |
| Nama developer di footer / lembar | `index.html` (footer `.app-footer` dan `.sheet-foot`) dan `README.md` |
| Data awal Profil | `app.js` — objek `DEFAULT_PROFILE` |

Alur edit yang biasa dipakai: ubah file di repo → commit → push ke branch
`main` → Cloudflare Pages otomatis deploy ulang. Periksa hasil live
setelah deploy.

## Struktur file

- `index.html` — struktur halaman dan lembar One Sheet
- `styles.css` — semua tampilan, termasuk aturan `@media print`
- `app.js` — logika: minggu Senin–Minggu, kegiatan, persetujuan mentor,
  rekap, profil, mode offline (localStorage), ekspor/impor JSON
- `README.md` — dokumen ini
