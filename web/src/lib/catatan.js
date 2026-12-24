// Daftar bab Catatan Interaktif STRIKE. Filenya ada di folder catatan-iup/bab dan dilayani
// server di /catatan/bab/<id>.html (hanya untuk pengguna yang sudah masuk).
// `s` = jumlah bagian yang bisa ditandai "Paham" di bab itu; `quiz` = soal terkurasi; `bank` = soal bank.
import { load } from './storage.js';

export const CATATAN_UNITS = [
  { code: 'NUMERIK', name: 'Numerik', note: 'Hitungan, pola, dan data' },
  { code: 'LOGIKA', name: 'Logika', note: 'Deduksi, urutan, dan argumen' },
  { code: 'VERBAL', name: 'Verbal', note: 'Kosakata dan hubungan kata' },
  { code: 'ENGLISH', name: 'English', note: 'Reading, structure, dan paragraf' },
  { code: 'TOEFL', tone: 'NONVERBAL', img: 'ENGLISH', name: 'TOEFL / ELPT', note: 'Format, structure, reading, listening' },
  { code: 'KHUSUS', name: 'SJT', note: 'Penilaian situasi klinis, khusus UGM' },
];

export const CATATAN = [
  { id: "N1", unit: "NUMERIK", title: "Aritmetika & Soal Cerita", desc: "persen, rasio, kerja, jarak, dan rata-rata", s: 8, quiz: 26, bank: 217, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "N2", unit: "NUMERIK", title: "Aljabar & Persamaan", desc: "variabel, persamaan, dan \"tidak dapat ditentukan\"", s: 7, quiz: 32, bank: 113, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "N3", unit: "NUMERIK", title: "Barisan & Pola Bilangan", desc: "deret angka dan huruf", s: 8, quiz: 18, bank: 138, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "N4", unit: "NUMERIK", title: "Geometri & Ruang", desc: "skala, bangun datar, kubus, jam, dan lingkaran", s: 7, quiz: 23, bank: 45, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "N5", unit: "NUMERIK", title: "Himpunan & Diagram Venn", desc: "hitung irisan, gabungan, dan hubungan antar kelompok", s: 8, quiz: 20, bank: 46, kampus: ["UNAIR", "UI"] },
  { id: "N6", unit: "NUMERIK", title: "Statistika, Data, dan Peluang", desc: "baca tabel dan grafik, hitung rata-rata, median, dan peluang", s: 7, quiz: 18, bank: 11, kampus: ["UNAIR", "UI"] },
  { id: "N7", unit: "NUMERIK", title: "Perbandingan Kuantitas", desc: "bandingkan dua besaran: lebih besar, lebih kecil, sama, atau tidak pasti", s: 7, quiz: 28, bank: 16, kampus: ["UNAIR", "UGM"] },
  { id: "L1", unit: "LOGIKA", title: "Silogisme & Deduksi", desc: "kesimpulan yang pasti benar", s: 8, quiz: 17, bank: 77, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "L2", unit: "LOGIKA", title: "Penalaran Kondisional (Jika–Maka)", desc: "kalau P maka Q, lalu apa yang pasti?", s: 8, quiz: 25, bank: 81, kampus: ["UNAIR", "UI"] },
  { id: "L3", unit: "LOGIKA", title: "Urutan, Jadwal, dan Posisi Duduk", desc: "susun, saring, lalu cek pasti atau mungkin", s: 7, quiz: 28, bank: 305, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "L4", unit: "LOGIKA", title: "Penalaran Kritis", desc: "kesimpulan, asumsi, sebab-akibat, dan kecukupan data", s: 6, quiz: 44, bank: 100, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "L5", unit: "LOGIKA", title: "Keluarga, Arah, Sandi, Beda Sendiri", desc: "hubungan keluarga, arah mata angin, sandi huruf, bahasa buatan, dan odd-one-out", s: 8, quiz: 48, bank: 57, kampus: ["UNAIR", "UI"] },
  { id: "L6", unit: "LOGIKA", title: "Penalaran Figural", desc: "deret gambar, matriks, gambar yang berbeda, analogi, dan bayangan cermin", s: 7, quiz: 16, bank: 14, kampus: ["UNAIR"] },
  { id: "V1", unit: "VERBAL", title: "Sinonim & Antonim", desc: "kosakata yang dipakai, bukan dihafal mati", s: 7, quiz: 25, bank: 500, kampus: ["UNAIR", "UGM"] },
  { id: "V2", unit: "VERBAL", title: "Analogi Kata", desc: "cari kalimat jembatan antar dua kata", s: 8, quiz: 25, bank: 909, kampus: ["UNAIR", "UGM"] },
  { id: "V3", unit: "VERBAL", title: "Sentence Completion", desc: "memilih kata atau frasa yang tepat untuk melengkapi kalimat", s: 6, quiz: 39, bank: 55, kampus: ["UNAIR", "UGM"] },
  { id: "E1", unit: "ENGLISH", title: "Reading Comprehension", desc: "baca cerdas, jawab dari bukti", s: 8, quiz: 18, bank: 819, kampus: ["UNAIR", "UI"] },
  { id: "E2", unit: "ENGLISH", title: "Structure & Written Expression", desc: "tata bahasa yang diuji, bukan dihafal", s: 7, quiz: 23, bank: 318, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "E3", unit: "ENGLISH", title: "Paragraf: Susun, Lengkapi, dan Parafrasa", desc: "menyusun kalimat acak, melengkapi paragraf, memparafrasa, dan menyunting teks", s: 7, quiz: 39, bank: 66, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "S1", unit: "KHUSUS", title: "SJT: Situasi Klinis dan Profesionalisme", desc: "urutkan atau pilih tindakan yang paling tepat sebagai dokter muda", s: 8, quiz: 20, bank: 0, kampus: ["UGM"] },
  { id: "T1", unit: "TOEFL", title: "TOEFL/ELPT: Format, Strategi Umum, dan Skor", desc: "mulai dari sini: apa yang diuji, bagaimana mengatur waktu, cara menaksir skor", s: 6, quiz: 7, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "T2", unit: "TOEFL", title: "Structure I: Kalimat, Klausa, dan Penghubung", desc: "skill 1–19: subjek, kata kerja, klausa, inversi", s: 9, quiz: 21, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "T3", unit: "TOEFL", title: "Structure II: Kesepakatan, Paralel, Perbandingan, Kata Kerja", desc: "skill 20–38: subjek–kata kerja, paralelisme, bentuk dan pemakaian kata kerja, pasif", s: 10, quiz: 18, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "T4", unit: "TOEFL", title: "Structure III: Kata Benda, Kata Ganti, Sifat/Keterangan, Artikel, Kata Depan", desc: "skill 39–60: bentuk kata dan pemakaian", s: 8, quiz: 23, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "T5", unit: "TOEFL", title: "Reading: Strategi dan Jenis Soal", desc: "13 skill membaca: gagasan utama, detail, kosakata, nada dan tujuan", s: 9, quiz: 16, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
  { id: "T6", unit: "TOEFL", title: "Listening: Strategi Bagian A, B, dan C", desc: "27 strategi mendengar: percakapan pendek, percakapan panjang, ceramah", s: 8, quiz: 14, bank: 0, kampus: ["UNAIR", "UGM", "UI"] },
];

// Subtopik di bank soal → bab catatan yang menjelaskannya.
const SUB_TO_BAB = {
  'VERBAL.SINONIM': 'V1', 'VERBAL.ANTONIM': 'V1', 'VERBAL.ANALOGI': 'V2', 'VERBAL.SENTENCE_COMPLETION': 'V3',
  'ENGLISH.READING': 'E1', 'ENGLISH.STRUCTURE': 'E2', 'ENGLISH.PARAGRAF': 'E3',
  'NUMERIK.BARISAN': 'N3', 'NUMERIK.ARITMETIKA': 'N1', 'NUMERIK.ALJABAR': 'N2', 'NUMERIK.GEOMETRI': 'N4',
  'NUMERIK.PERBANDINGAN_KUANTITAS': 'N7', 'NUMERIK.HIMPUNAN': 'N5', 'NUMERIK.DATA': 'N6',
  'LOGIKA.SILOGISME': 'L1', 'LOGIKA.KONDISIONAL': 'L2', 'LOGIKA.URUTAN': 'L3', 'LOGIKA.PENALARAN_KRITIS': 'L4',
  'LOGIKA.HUBUNGAN_KELUARGA': 'L5', 'LOGIKA.BAHASA_BUATAN': 'L5',
  'NONVERBAL.FIGURAL': 'L6', 'NONVERBAL.DIAGRAM': 'N5', 'KHUSUS.SJT': 'S1',
};

export const babFor = (subtopic) => CATATAN.find((b) => b.id === SUB_TO_BAB[subtopic]) || null;

/** Alamat bab. Pilihan kampus ikut dikirim supaya kotak "gaya kampus" di catatan langsung sesuai. */
export function babUrl(id, targets = []) {
  const k = targets.length ? `?k=${targets.join(',')}` : '';
  return `/catatan/bab/${id}.html${k}`;
}

/** Kemajuan membaca ditulis oleh halaman bab di localStorage yang sama. */
export function babProgress(bab) {
  const done = Object.values(load(`strike-${bab.id}-done`, {}) || {}).filter(Boolean).length;
  return bab.s ? Math.min(1, done / bab.s) : 0;
}
