<p align="center">
  <img src="public/logo-motoq.png" alt="MotoQ Logo" width="110" />
</p>

<h1 align="center">MotoQ — Garasi Digital & Pengingat Servis (Offline Edition)</h1>

<p align="center">
  Aplikasi manajemen perawatan kendaraan, catatan BBM, dan brankas dokumen pribadi yang berjalan <strong>100% offline di perangkat Anda</strong> — tanpa login, tanpa server, dan tanpa pelacakan data.
</p>

<p align="center">
  <a href="https://github.com/nrz0097/motoq-offline/releases/latest/download/MotoQ-Offline.apk">
    <img src="https://img.shields.io/badge/Download-APK%20Android%20(v2.0.0)-10B981?style=for-the-badge&logo=android&logoColor=white" alt="Download MotoQ Offline APK" />
  </a>
</p>

> [!WARNING]
> **Disclaimer (Hasil Vibecoding):** Aplikasi ini dibuat menggunakan metode *vibecoding* (pengembangan berbantuan AI). Oleh karena itu, masih ada kemungkinan terdapat bug, error tak terduga, atau ketidaksempurnaan lainnya. Gunakan secara bijak dan pastikan untuk rutin melakukan **Backup (.json)** agar data Anda tetap aman. Laporan bug atau saran perbaikan dapat disampaikan melalui halaman [Issues](https://github.com/nrz0097/motoq-offline/issues).

---

## Download APK Android

Anda dapat langsung mengunduh file installer Android (`.apk`) dengan 1 klik:

- **Direct Download APK (v2.0.0):** [Download MotoQ-Offline.apk](https://github.com/nrz0097/motoq-offline/releases/latest/download/MotoQ-Offline.apk)
- **Halaman Releases:** [GitHub Releases](https://github.com/nrz0097/motoq-offline/releases)
- **Alternatif di Repo:** [`releases/MotoQ-Offline.apk`](releases/MotoQ-Offline.apk)

### Cara Install di Android
1. Unduh file `MotoQ-Offline.apk` ke ponsel Android Anda.
2. Buka file `.apk` tersebut melalui File Manager atau notifikasi unduhan.
3. Jika diminta, aktifkan izin **Install dari sumber tidak dikenal (Install unknown apps)** untuk browser/file manager Anda.
4. Tekan **Install** dan MotoQ siap digunakan secara offline.

> **Catatan Privasi:** Versi ini sepenuhnya **lokal (offline-first)**. Tidak memerlukan akun Google, tidak terhubung ke Firebase/cloud, dan seluruh data kendaraan, servis, BBM, serta dokumen tersimpan hanya di memori perangkat Anda (IndexedDB). Gunakan fitur **Manajemen Database → Backup (.json)** secara berkala untuk mencadangkan data Anda sendiri.

---

## Kegunaan Aplikasi

**MotoQ** dirancang untuk pemilik motor maupun mobil yang ingin merawat kendaraannya secara teratur tanpa repot mencatat manual:
- Mengetahui kapan jadwal servis berikutnya tiba berdasarkan **odometer (km)** maupun **tanggal/waktu**.
- Memantau **kondisi perawatan unit** secara instan lewat indikator **Grade A–E** dan persentase status servis.
- Mencatat **pengisian bahan bakar (BBM)** sekaligus melihat tren efisiensi (`km/L`) dan pengeluaran bulanan.
- Menyimpan masa berlaku dokumen penting (**STNK, Pajak Tahunan, SIM, Asuransi**) agar tidak telat perpanjang.

---

## Fitur Utama

### 1. Garasi Multi-Unit & Update Odometer Cepat
- Kelola beberapa kendaraan sekaligus (motor/mobil) dengan tampilan swipe carousel di beranda.
- Indikator status servis **Grade A–E** & persentase kesehatan servis berdasarkan jadwal paling mendesak.
- Tombol **Update Odometer** cepat dengan teks otomatis terblok agar langsung bisa diketik.
- Simpan detail unit lengkap (plat nomor, tahun, tipe, warna, nomor rangka/mesin, nama pemilik, dan foto unit).
- **Bagikan Kartu Histori Unit (PNG):** ekspor ringkasan kondisi & riwayat servis kendaraan menjadi gambar untuk dibagikan saat jual-beli atau dokumentasi.

### 2. Riwayat Servis & Pencatatan Cepat
- Catat jenis servis (Ganti Oli, Servis Rutin, Kampas Rem, Ban, dll.) lengkap dengan biaya, odometer, bengkel, catatan, dan interval servis berikutnya (km & bulan).
- Mendukung **multiple interval servis** per kendaraan — pengingat otomatis melacak setiap kategori servis secara terpisah.
- Tombol **+** di bottom bar untuk pencatatan cepat Servis maupun BBM (otomatis memilih unit yang sedang aktif di beranda).
- Pencarian, filter, serta pengurutan data (Terbaru, Terlama, Biaya Tertinggi, Biaya Terendah).

### 3. Catatan BBM & Harga Bahan Bakar per Tipe
- Atur daftar jenis BBM beserta harga per liter (contoh: Pertalite, Pertamax, Pertamax Turbo, Dexlite, dll.).
- Kalkulasi otomatis dua arah saat mencatat BBM: isi jumlah liter → total rupiah terhitung otomatis, atau isi nominal rupiah → jumlah liter terhitung otomatis.
- Perhitungan efisiensi konsumsi bahan bakar (`km/L`) antar pengisian.

### 4. Analisa & Grafik Interaktif
- Grafik pengeluaran servis dan grafik konsumsi/biaya BBM per bulan.
- Ringkasan grafik compact 2 kolom langsung di beranda yang mengikuti unit yang sedang dipilih.

### 5. Brankas Dokumen (Kendaraan & Pemilik)
- Pisahkan dokumen berdasarkan **Kendaraan** (STNK, Pajak, BPKB, Asuransi) maupun **Pemilik** (SIM A, SIM C, dll.).
- Kelola daftar nama pemilik yang dapat digunakan ulang di form unit maupun dokumen.

### 6. Pengingat & Notifikasi Lokal
- Halaman **Pengingat** khusus untuk memantau jadwal servis terdekat dan masa berlaku dokumen.
- Notifikasi lokal Android terjadwal (H-30, H-14, H-7, H-3, H-1, hingga Hari H) dengan jam pengingat yang bisa diatur sendiri di **Pengaturan Reminder**.

### 7. Backup & Restore Lokal (`.json`)
- Ekspor seluruh data (unit, servis, BBM, jenis BBM, dokumen, pemilik, kategori, dan pengaturan reminder) ke file `.json`.
- Pulihkan data kapan saja dari file cadangan `.json` (mendukung Android Storage Access Framework).

### 8. Tampilan Modern & Tema Fleksibel
- Mendukung **Mode Terang**, **Mode Gelap**, dan **Ikuti Sistem**.
- Antarmuka minimalis mobile-first dengan navigasi cepat dan orientasi potret terkunci.

---

## Teknologi yang Digunakan

- **Frontend:** Next.js 15 (Static Export), React 19, TypeScript, Tailwind CSS, Radix UI, Recharts, Lucide Icons
- **Database Lokal:** Dexie.js (IndexedDB)
- **Mobile Runtime:** Capacitor 8 (Android Native Bridge, Local Notifications, StatusBar, Camera, Filesystem)

---

## Menjalankan & Build dari Source Code (Developer)

### Prasyarat
- Node.js 20+ & npm
- Android Studio (JDK 21 / JBR + Android SDK) jika ingin build APK sendiri

### Langkah-langkah
```bash
# 1. Clone repositori
git clone https://github.com/nrz0097/motoq-offline.git
cd motoq-offline

# 2. Install dependensi
npm install

# 3. Jalankan mode pengembangan (Web)
npm run dev
# Buka http://localhost:9002

# 4. Build Web & Sync ke proyek Android
npm run cap:sync

# 5. Build APK Android (Debug)
npm run build:android
```

Hasil build APK tersedia di:
`android/app/build/outputs/apk/debug/app-debug.apk`

---

## Lisensi & Pembuat

Dibuat oleh **@vsl.vctm**.  
Silakan gunakan dan bagikan secara bebas untuk kebutuhan pencatatan kendaraan pribadi.
