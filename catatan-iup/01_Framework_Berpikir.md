# STRIKE · Catatan Interaktif IUP Kedokteran: Framework Berpikir

Dokumen ini menjawab langkah 1 dari permintaanmu. Bahan acuannya adalah catatan interaktif MEDCOEL FK UNAIR (Patologi Klinik), lalu disesuaikan untuk anak SMA.

## 1. Prinsip

1. **Lahir dari soal, bukan dari buku.** Setiap bab dibentuk dari soal asli UGM, UI, dan UNAIR yang ada di bank. Isi catatan hanya yang dibutuhkan untuk menjawab soal-soal itu.
2. **Dari nol, lalu ke kecepatan.** Siswa SMA belum tentu kuat di dasarnya. Tiap bab mulai dari definisi dan analogi, baru ke trik waktu. Tes ini kejar-kejaran dengan waktu, jadi kecepatan tetap tujuan akhir.
3. **Kenapa, bukan hanya apa.** Setiap aturan datang dengan alasannya. Alasan itu yang membuat siswa bisa menghadapi soal yang belum pernah dilihat.
4. **Siswa mengerjakan dulu, baru membaca jawaban.** Hampir semua konsep dimulai dengan "Tebak dulu". Ini yang membedakan catatan ini dari catatan bacaan biasa.
5. **Sadar kampus.** Satu konsep yang sama ditanyakan dengan gaya yang berbeda di tiap kampus, dan catatan menandai itu.
6. **Semua soal bab terpetakan.** Tidak ada soal bank yang tertinggal di luar bab. Soal yang konsepnya tidak ada di catatan ditambahkan konsepnya.
7. **Akurat.** Kunci jawaban diperiksa dengan kode atau hitungan ulang. Soal yang kuncinya belum terverifikasi diberi tanda ⚠️ dan tidak disamarkan.

## 2. Struktur buku (menunggu ACC)

Soal sudah dikelompokkan per kampus, jadi catatan mengikuti itu:

```
Buku UGM   → Unit (Verbal · Numerik · English ACEPT · SJT)        → Bab
Buku UI    → Unit (Logika · English · Matematika & QR)            → Bab
Buku UNAIR → Unit (Verbal · English/Reading · Numerik · Logika · Figural) → Bab
```

Banyak konsep yang sama muncul di dua atau tiga kampus (misalnya pola bilangan, silogisme). Supaya tidak ditulis tiga kali, rekomendasiku:

- **Modul Inti** ditulis sekali, lengkap (dari nol, rantai berpikir, tabel, latihan).
- Di tiap buku kampus, bab itu muncul sebagai **Bab Kampus**: ringkas, memuat tautan ke Modul Inti, bagian "Gaya soal kampus ini", dan seluruh soal kampus itu yang terpetakan.

Hasilnya siswa yang hanya menarget satu kampus punya jalur belajar sendiri, tanpa duplikasi isi.

## 3. Template satu bab (14 komponen)

Diadaptasi dari catatan MEDCOEL, dengan tambahan untuk interaktivitas:

| # | Komponen | Fungsi |
|---|---|---|
| 1 | **Kasus pembuka** + tebak dulu | Memancing rasa ingin tahu dan menunjukkan kenapa bab ini penting |
| 2 | **Dari nol** | Definisi, istilah, analogi. Istilah baru bisa diketuk untuk melihat artinya |
| 3 | **Intuisi** | Kenapa aturannya begitu |
| 4 | **Rantai berpikir** (stepper) | Langkah demi langkah, bisa maju dan mundur |
| 5 | **Jenis soal / pola** | Satu kartu per jenis: kapan curiga, tebak dulu, jawaban, variasi sulit |
| 6 | **Alat interaktif bab** | Misalnya Detektif Pola (bab N3), diagram Venn yang bisa digeser (silogisme), jam dan kalender (aritmetika) |
| 7 | **Tabel dan hafalan** | Dengan mode sembunyikan jawaban untuk menguji diri |
| 8 | **Gaya tiap kampus** | Format, jebakan, dan strategi waktu khas UGM, UI, UNAIR |
| 9 | **Jebakan** | Kesalahan yang paling sering terjadi |
| 10 | **Ringkasan** | Maksimal 5 poin |
| 11 | **Cek cepat** | 1–2 pertanyaan per bagian |
| 12 | **Kartu balik** | 4–6 kartu hafalan |
| 13 | **Latihan soal asli** | Semua soal bab itu, per kampus, jawaban langsung dibahas, mode waktu, peta bagian yang lemah |
| 14 | **Catatan sumber dan verifikasi** | Soal mana yang kuncinya dihitung ulang, dan hal yang perlu dicek |

Fitur lintas bab: progres per bagian (tombol "Paham"), bintang hasil latihan, dan tautan "ulangi bagian yang salah". Semuanya tersimpan di perangkat siswa.

## 4. Jenis bab beda, interaktifnya beda

Interaktivitas disesuaikan dengan sifat bab, bukan template yang sama untuk semuanya.

| Kelompok | Contoh interaktif |
|---|---|
| Numerik | Alat bedah angka, kalkulator langkah, "tebak aturannya" |
| Logika | Diagram Venn yang bisa digeser, bagan duduk yang bisa disusun, tabel kondisi benar-salah |
| Verbal dan English | Kartu kosakata balik, uji hubungan analogi, soal bacaan dengan penanda kalimat bukti |
| SJT | Skenario bercabang dengan umpan balik per pilihan |

## 5. Kontrol mutu

- Kunci jawaban: dihitung ulang dengan kode untuk bab numerik dan logika; verbal dan English dicek dengan kunci sumber.
- Soal tanpa kunci dari file sumber (1.761 dari 5.684 soal unik) ditandai ⚠️ sampai kuncinya terverifikasi.
- Soal berupa gambar dibaca dari gambarnya, bukan diperkirakan dari teks.
- Setiap bab diuji di layar HP (lebar 390 px) dan dijalankan penuh: kuis, alat interaktif, dan simpan progres.
- Isi tidak menyalin soal atau teks dari sumber luar. Penjelasan ditulis sendiri.

## 6. Yang perlu kamu putuskan (ACC)

1. Struktur **3 buku kampus + Modul Inti** (bagian 2), atau satu buku per topik saja?
2. Urutan pengerjaan bab. Usulanku: bab dengan soal terbanyak dan paling merata di kampus dulu (lihat `02_Peta_Bab.md`).
3. Soal tanpa kunci: boleh aku hitung kuncinya dengan kode (numerik dan logika) dan tandai ⚠️ untuk verbal yang tidak bisa dipastikan?
4. Format akhir: halaman HTML mandiri seperti contoh bab N3, atau masuk ke web belajar yang sudah ada? Kalau ke web yang sudah ada, aku perlu tahu format impornya.
5. Maskot Kucing Dokter dari folder `aset gambar` dipakai di semua bab?


---

## Keputusan akhir (setelah ACC contoh bab)
- **Satu catatan untuk UGM, UI, UNAIR** dengan pilihan kampus (boleh lebih dari satu). Bagian yang berbeda antar kampus dipisah di kotak "Gaya tiap kampus". Kampus lain bisa ditambahkan kapan saja.
- Folder keluaran: `Catatan/`. Buka `index.html`.
- Dua puluh bab selesai: N1–N7, L1–L6, V1–V3, E1–E3, S1. Lihat `02_Peta_Bab.md`.
- Kunci jawaban yang dihitung ulang dengan kode ditandai di tiap bab. Soal dengan kunci bermasalah tidak ditampilkan.
