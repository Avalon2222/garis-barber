# Garis Barber Co. 💈

**Your chair, booked in a minute.**

Website booking untuk UMKM jasa, dicontohkan lewat sebuah barbershop di Kemang. Tamu memilih layanan, barber, dan jam yang benar-benar masih kosong, lalu menerima konfirmasi dan pengingat lewat WhatsApp. Pemilik melihat semua jadwal, okupansi kursi, dan antrean pengingat dalam satu dashboard.

**Demo live: https://garis.adfastones.com**

![Beranda Garis Barber Co.: judul besar "Potong rapi. Tanpa antre." dan kartu kursi kosong berikutnya](docs/screenshots/01_home.png)

> **Concept project.** Garis Barber Co. adalah barbershop fiktif. Nama, alamat, nomor, ulasan, dan harga di repo ini rekaan untuk keperluan demo. Booking hanya disimpan di browser pengunjung, tidak ada pesan WhatsApp yang benar-benar dikirim.

## 🇬🇧 In English

Garis is an appointment-booking website for small service businesses, shown as a (fictional) barbershop in South Jakarta. Guests pick a service, a barber (or "anyone"), and a time that is genuinely free for the whole appointment, then get a WhatsApp confirmation plus reminders the day before and two hours ahead. They can reschedule or cancel on their own with a booking code.

The owner gets a dashboard with every barber's day on one calendar, chair occupancy, expected revenue, the WhatsApp reminder queue and walk-in entry, so online bookings never clash with guests at the door. Built with Next.js and TypeScript, bilingual (ID/EN), no database: the scheduling engine is plain, tested TypeScript.

## Masalah yang diselesaikan

Barbershop, salon, dan klinik kecil biasanya menerima booking lewat chat WhatsApp. Admin harus membalas "jam 4 masih kosong?" satu per satu, mencatat di buku, dan tetap saja ada jadwal bentrok atau tamu yang lupa datang.

Garis memindahkan semua itu ke satu alur yang jalan sendiri:

| Untuk tamu | Untuk pemilik |
| --- | --- |
| Harga dan durasi terlihat dari awal | Semua barber dalam satu kalender harian |
| Hanya jam yang benar-benar kosong yang bisa dipilih | Booking online dan walk-in tidak pernah bentrok |
| Konfirmasi + pengingat H-1 dan 2 jam sebelum lewat WhatsApp | Antrean pengingat terlihat, bisa dikirim manual |
| Ganti jadwal atau batal sendiri dengan kode booking | Okupansi kursi, estimasi omzet, dan jumlah tidak datang |
| Tambah ke kalender HP (.ics) | Okupansi 7 hari untuk atur shift dan promo |

## Yang bisa dicoba

1. Di beranda, kartu **Kursi kosong berikutnya** membaca jadwal secara langsung. Ketuk salah satu jam untuk langsung ke formulir.
2. Buka **Booking**, pilih layanan dan barber, lalu ambil jam. Tanggal yang penuh atau hari libur barber otomatis tidak bisa dipilih.
3. Setelah konfirmasi, lihat tiket booking dan isi tiga pesan WhatsApp yang dijadwalkan.
4. Buka **Cek booking** untuk ganti jadwal atau membatalkan.
5. Buka **Dashboard pemilik**: booking kamu muncul di kalender bersama booking contoh. Coba tambah walk-in atau tandai selesai.

Tambahkan `?t=2026-12-21T14:10` ke URL untuk membekukan jam toko (WIB), berguna untuk mencoba jam sibuk, dan `?lang=en` untuk bahasa Inggris.

| Booking | Konfirmasi | Dashboard pemilik |
| --- | --- | --- |
| ![Pilih tanggal dan jam](docs/screenshots/02_booking.png) | ![Tiket booking dan pesan WhatsApp](docs/screenshots/03_confirmed.png) | ![Kalender semua barber](docs/screenshots/04_owner.png) |

| Mobile | | |
| --- | --- | --- |
| ![Beranda di HP](docs/screenshots/05_mobile_home.png) | ![Pilih jam di HP](docs/screenshots/06_mobile_booking.png) | ![Dashboard di HP](docs/screenshots/07_mobile_owner.png) |

## Cara kerjanya

```
Layanan + add-on ──► durasi & harga (quote)
                         │
Barber / "siapa saja" ──►│
                         ▼
Jadwal: jam buka, shift, hari libur, istirahat Jumat, booking lain
                         │
                         ▼
daySlots(): jam mulai tiap 30 menit yang kosong untuk SELURUH durasi
                         │
                         ▼
createBooking(): cek ulang slot ── kode GRS-XXXX ── reminderPlan()
                                                     ├─ konfirmasi (langsung)
                                                     ├─ H-1 jam 19.00
                                                     └─ 2 jam sebelum
```

- **Tidak ada bentrok.** Slot dihitung dari shift barber, hari libur, jeda salat Jumat, dan setiap booking yang ada. Slot dicek sekali lagi tepat sebelum booking disimpan.
- **"Siapa saja" yang adil.** Kalau tamu tidak memilih barber, sistem memberi jam ke barber yang paling sedikit jam kerjanya hari itu.
- **Pengingat yang masuk akal.** Pengingat yang waktunya sudah lewat saat booking dibuat dilewati, jadi booking untuk nanti sore tidak menerima pesan "sampai ketemu besok". Booking yang dibatalkan menghentikan pengingat yang tersisa.
- **Data contoh yang stabil.** Booking tamu lain dibuat deterministik per tanggal, jadi setiap pengunjung melihat jadwal yang sama dan jadwal tidak bergeser seiring jam berjalan.
- **Aman untuk demo.** Tautan WhatsApp tidak pernah berisi nomor tujuan, jadi WhatsApp akan meminta kamu memilih kontak sendiri.

Di versi produksi, `localStorage` diganti database (misalnya Postgres atau Google Sheets) dan pengingat dikirim terjadwal lewat WhatsApp Business API atau penyedia seperti Fonnte. Mesin jadwal di `src/lib/` bisa dipakai apa adanya di server.

## Struktur

```
src/
├── data/            # semua fakta bisnis: toko, layanan, barber
├── lib/
│   ├── schedule.ts  # slot kosong, barber tercepat, cek ulang slot
│   ├── bookings.ts  # buat booking, ganti jadwal, batas waktu perubahan
│   ├── reminders.ts # rencana dan isi pesan WhatsApp (ID/EN)
│   ├── seed.ts      # booking contoh yang deterministik
│   ├── stats.ts     # okupansi, omzet, tidak datang
│   ├── ics.ts       # file kalender
│   └── store.ts     # penyimpanan di browser
├── components/      # beranda, alur booking, tiket, dashboard pemilik
└── app/             # halaman: /, /booking, /booking/saya, /owner
tests/               # 30+ tes untuk mesin jadwal dan pesan
```

Mau dipakai untuk salon atau klinik? Cukup ubah `src/data/`: nama layanan, durasi, harga, staf, shift, dan hari libur. Semua tampilan dan logika membaca dari sana.

## Menjalankan secara lokal

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # tes mesin jadwal, booking, dan pesan
npm run typecheck
npm run build
```

Butuh Node.js 22 atau lebih baru. Tidak ada environment variable yang wajib.

## Teknologi

Next.js 16 (App Router), React 19, TypeScript, CSS biasa tanpa framework, font self-hosted (Big Shoulders Display, Instrument Sans, Instrument Serif). Tes memakai `node --test`. Situs memasang Content Security Policy yang ketat dan tidak memuat tracker.

## Lisensi

Hak cipta dilindungi, bukan open source. Lihat [LICENSE](LICENSE).
