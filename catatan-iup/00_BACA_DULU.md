# STRIKE · Catatan Interaktif IUP (UGM, UI, UNAIR)

**Cara membuka:** buka `index.html` (di folder ini) dengan Chrome atau Safari. Tiap bab adalah satu file di folder `bab/` dan berdiri sendiri, jadi boleh dikirim satuan lewat WhatsApp atau Drive. Tautan antar halaman memakai alamat relatif, jadi **jaga folder `bab` tetap di samping `index.html`**.

**Satu catatan untuk tiga kampus.** Di bagian atas hub dan setiap bab ada pilihan kampus (UGM, UI, UNAIR, boleh lebih dari satu). Pilihanmu menentukan soal latihan dan kotak "gaya kampus" yang tampil. Kampus lain selalu bisa ditambahkan kapan saja. Bagian yang memang berbeda antar kampus (format soal, jebakan, strategi waktu) dipisahkan di kotak tersendiri.

**Dua bahasa.** Tombol **ID / EN** di pojok atas hub dan tiap bab mengganti seluruh catatan (penjelasan, tabel, alat interaktif, pembahasan) antara Indonesia dan English; pilihan tersimpan. Soal bank dari file sumber tetap dalam bahasa aslinya, dan angka tetap bergaya Indonesia (1.000 = seribu, 0,5 = 0.5). Teks yang belum sempat diterjemahkan tampil dalam bahasa Indonesia.

**Bab TOEFL (T1–T6).** Format dan skor ELPT, Structure (60 keterampilan), Reading (13 keterampilan), dan Listening (27 strategi), untuk semua kampus. Penjelasan ditulis ulang dengan kata dan contoh sendiri (modul ELPT UNAIR bertanda internal), soal latihannya buatan STRIKE. Listening memakai suara bawaan perangkat, bukan rekaman.

## Isi folder
- `index.html`: daftar 26 bab, pilihan kampus, dan tombol bahasa ID/EN.
- `bab/`: 26 file bab (N1–N7 Numerik, L1–L6 Logika, V1–V3 Verbal, E1–E3 English, S1 SJT, T1–T6 TOEFL).
- `01_Framework_Berpikir.md`: kerangka berpikir penyusunan catatan.
- `02_Peta_Bab.md`: tabel bab, jumlah soal, dan alat interaktif.
- `03_Peta_Soal_ke_Bab.csv`: setiap soal sumber dipetakan ke bab, lengkap dengan status kunci.
- `_sumber/`: bahan pembuat (data, spesifikasi bab, mesin halaman). Hanya perlu dibuka kalau bab ingin diubah; jalankan `python3 build.py` di folder itu.

## Isi tiap bab
Kasus pembuka (tebak dulu) → Dari nol → Alat interaktif → Rantai berpikir lima langkah → Jenis soal yang berulang (kartu ketuk-untuk-buka) → Gaya tiap kampus → Jebakan, ringkasan, dan kartu hafalan → Latihan soal berpembahasan (terkurasi, atau bank lengkap) dengan mode waktu.

## Hal yang perlu diketahui
- Kunci soal sumber dipakai apa adanya, kecuali yang terbukti salah (dibuang) atau dihitung ulang dengan kode (ditandai di tiap bab).
- Soal bergambar (diagram Venn UNAIR, figural, deret gambar) tampil dengan gambar dari file sumber.
- Pembahasan "dari bank STRIKE" adalah teks AI dari file sumber dan belum dicek satu per satu.
- Kemajuan belajar tersimpan di peramban (localStorage). Kalau dibuka dari file lokal di beberapa peramban, pilihan kampus dan kemajuan bisa terpisah per file.
