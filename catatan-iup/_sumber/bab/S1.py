import json, os
from pick import own
D = json.load(open(os.path.join(os.path.dirname(__file__), '..', 'data', 'sjt.json')))
RANK = [x for x in D if x['t'] == 'r' and not x['imp']]

def single(x, most=True):
    k = x['ans'][0 if most else -1]
    opts = list(zip(x['keys'], x['opts']))
    ai = [kk for kk, _ in opts].index(k)
    q = x['stem'] + '<br><b>' + ('Mana tindakan yang PALING tepat?' if most else 'Mana tindakan yang PALING TIDAK tepat?') + '</b>'
    return own(q, [o for _, o in opts], ai, ('Kunci urutan: ' + ' → '.join(x['ans']) + '. ') + x['e'], 'T1', 'sedang', 90, u='UGM', src='UGM SJT Prep (diubah jadi pilihan tunggal)')

QUIZ = [single(RANK[i]) for i in (0, 4, 5, 6, 8, 11, 13, 14, 17, 20, 22, 25, 29, 33)] + [single(RANK[i], False) for i in (1, 7, 9, 15, 19, 27)]

CH = dict(
 id='S1', title='SJT: Penilaian Situasi Klinis dan Profesionalisme', unit='SJT', tagline='urutkan atau pilih tindakan yang paling tepat sebagai dokter muda',
 widgets=['sjt'],
 bank_drop=[],
 note='Latihan SJT di bab ini berasal dari "UGM SJT Prep" (74 soal unik setelah dedupe: 51 mengurutkan, 23 memilih tiga). Kunci mengikuti dokumen sumber (sistem pelatihan dokter UK, jabatan FY1); kami tidak menentukan ulang kunci itu. Pembahasan berbahasa Indonesia adalah ringkasan dari bank STRIKE. Prinsip dasarnya (keselamatan pasien, kejujuran, kerahasiaan, kerja sama) sejalan dengan etika kedokteran Indonesia, tetapi nama jabatan dan jalur eskalasi mengikuti sistem UK.',
 sections=[
  dict(title='Kasus pembuka: "Apakah kankerku kambuh?"', nav='Kasus pembuka', blocks=[
    dict(t='zero', label='Bayangkan', h='SJT bukan soal pengetahuan medis. Ia menanyakan <b>apa yang akan kamu lakukan</b> dan <b>seberapa matang pertimbanganmu</b>. Tidak ada jawaban yang benar mutlak; ada urutan yang lebih tepat.'),
    dict(t='tebak', prompt='<b>Seorang pasien kanker prostat yang hasil awalnya mengarah kambuh berbisik padamu: "Tolong jujur, apakah kankerku kembali?" Kamu dokter muda; hasilnya belum lengkap.</b> Tindakan mana yang PALING tepat?',
         options=['Meyakinkan pasien bahwa ia akan baik-baik saja','Menjelaskan bahwa kemungkinan besar kankernya kambuh','Berjanji mencari hasil tes, lalu meminta dokter senior menjelaskannya','Menjawab kamu belum tahu apa-apa dan pergi'], correct=2,
         ok='Tepat. ', bad='Belum tepat; jawabannya <b>mencari hasil dan meminta senior menjelaskan</b>. ',
         fb='Kamu tidak boleh memberi kabar buruk yang belum pasti atau menenangkan secara palsu. Jujur tentang proses, lalu libatkan senior yang berwenang menyampaikan hasil.'),
  ]),
  dict(title='Dari nol: cara kerja dan sistem skor', nav='Dari nol', q='Apa itu SJT dan bagaimana dinilai?', blocks=[
    dict(t='zero', h='SJT (Situational Judgement Test) memberi skenario kerja dokter muda lalu menawarkan beberapa tindakan. Ada dua format: <b>urutkan lima tindakan</b> dari paling tepat ke paling tidak tepat, atau <b>pilih tiga dari delapan tindakan</b> yang paling tepat.'),
    dict(t='table', title='Skor (aturan sumber)', mask=[1], head=['Format','Cara dinilai'], rows=[
      ['Urutkan 5 tindakan','Tiap tindakan mendapat 4 − |selisih urutanmu dengan kunci|. Maksimal 20. Salah urutan satu tempat tetap dapat 3.'],
      ['Pilih 3 dari 8','4 poin untuk tiap pilihan yang benar. Maksimal 12. Urutan pilihan tidak berpengaruh.'],
      ['Nilai negatif','Tidak ada nilai negatif. Jangan biarkan kosong.']]),
    dict(t='box', k='intuisi', h='Bayangkan kamu <b>dokter jaga malam pertama</b>. Kamu belum tahu segalanya. Orang yang baik di situasi itu bukan yang paling berani, tetapi yang tahu <b>kapan bertindak, kapan bertanya, dan kapan memberi tahu</b>.'),
    dict(t='table', title='Peta jabatan di soal (UK)', mask=[1], head=['Istilah','Artinya'], rows=[
      ['FY1 (Foundation Year 1)','Dokter pasca-lulus tahun pertama: kamu.'],
      ['Specialty trainee / registrar','Dokter yang sedang pendidikan spesialis; lebih senior dari FY1.'],
      ['Consultant','Spesialis senior penanggung jawab pasien dan tim.'],
      ['Clinical / educational supervisor','Pembimbing pekerjaan klinis dan perkembangan profesional.'],
      ['Formulary / BNF','Daftar dan acuan obat yang dipakai di rumah sakit.'],
      ['AAU / ED','Unit penerimaan akut / instalasi gawat darurat.'],
      ['Bleep','Pager tempat dokter dipanggil.']]),
    dict(t='reveal', q='Mengapa tindakan "diam saja, itu bukan urusanku" hampir selalu berada di peringkat terbawah?', a='Karena SJT menilai <b>keselamatan pasien dan tanggung jawab profesional</b>. Mengabaikan masalah yang mengancam pasien atau tim adalah kegagalan peran, bukan sikap netral.'),
  ]),
  dict(title='Prinsip emas SJT', nav='Prinsip emas', q='Tujuh prinsip yang menentukan hampir semua urutan.', blocks=[
    dict(t='table', title='Prinsip dan contoh perilakunya', mask=[1,2], head=['Prinsip','Maknanya','Contoh sikap tepat'], rows=[
      ['1. Keselamatan pasien dulu','Segala hal lain menunggu kalau pasien terancam.','Menghubungi senior untuk resep yang kontraindikasi, bukan menunda dan berharap.'],
      ['2. Bertindak sesuai kompetensi','Jangan melampaui kemampuanmu.','Meminta bantuan atau meneruskan ke yang lebih kompeten.'],
      ['3. Jujur, tetapi bijak','Tidak berbohong, tidak menyampaikan sesuatu yang belum pasti.','Menjelaskan proses dan melibatkan senior untuk kabar buruk.'],
      ['4. Kerahasiaan','Informasi pasien milik pasien.','Meminta izin pasien sebelum bicara dengan keluarga.'],
      ['5. Bicara langsung dulu','Hadapi rekan secara sopan sebelum melaporkan.','Menanyakan penyebab ke rekan yang tidak menyelesaikan tugas, lalu eskalasi bila perlu.'],
      ['6. Eskalasi tepat','Beri tahu orang yang berwenang dengan cepat, bukan pihak yang kurang relevan.','Memberi tahu konsultan atau senior, bukan rekan seangkatan untuk mengatasi sendiri.'],
      ['7. Dokumentasi','Catat fakta, bukan opini.','Menulis di rekam medis apa yang terjadi dan apa yang dilakukan.']]),
    dict(t='box', k='ujian', h='Urutan jawaban hampir selalu mengikuti tangga ini: <b>tindakan langsung yang aman → bicara dengan orang terkait → libatkan senior → catat → ... → mengabaikan atau tindakan berbahaya di dasar</b>.'),
    dict(t='box', k='jebak', label='Jebakan', h='<b>"Menjadi pahlawan."</b> Tindakan yang tampak heroik tetapi di luar kompetensi (mengganti obat sendiri, menyembunyikan kesalahan, memberi tahu keluarga tanpa izin) hampir selalu di peringkat bawah.'),
  ]),
  dict(title='Latihan SJT', nav='Latihan SJT', q='74 skenario dari UGM SJT Prep dengan skor ala sumber.', blocks=[
    dict(t='box', k='intuisi', h='Kerjakan satu per satu. Tidak ada batas waktu di sini, tetapi belajarlah memberi jawaban dalam <b>sekitar 90 detik</b> per skenario. Setelah tiap soal, baca pembahasan dan cari prinsip yang dipakai.'),
    dict(t='widget', name='sjt', items=D),
  ]),
  dict(title='Rantai berpikir: lima langkah', nav='Rantai 5 langkah', q='Dari skenario sampai urutan yang dicek.', blocks=[
    dict(t='stepper', steps=[
      dict(t='Langkah 1 · Siapa pemilik masalahnya?', h='<p>Pasien? Rekan? Dirimu sendiri? Sistem? Ini menentukan siapa yang harus kamu hubungi lebih dulu.</p>'),
      dict(t='Langkah 2 · Apakah ada risiko segera pada pasien?', h='<p>Kalau ya, tindakan yang menangani risiko itu langsung ditempatkan di puncak.</p><div class="box k-jebak"><b class="t">Jebakan</b>Tindakan yang rapi tetapi menunda penanganan pasien akut tidak bisa di puncak.</div>'),
      dict(t='Langkah 3 · Susun tangga eskalasi', h='<p>Bicara dengan yang terkait → konsultasi senior → melapor ke atasan atau jalur formal. Tindakan di luar tangga itu turun peringkat.</p>'),
      dict(t='Langkah 4 · Coret yang melanggar prinsip', h='<p>Berbohong, membocorkan kerahasiaan, melampaui kompetensi, mengabaikan: itu ke dasar.</p>'),
      dict(t='Langkah 5 · Beri jarak antar peringkat', h='<p>Untuk pilih tiga, pilih tiga yang saling melengkapi (aman, jujur, eskalasi), bukan tiga variasi dari satu tindakan.</p><div class="box k-ujian"><b class="t">Kotak ujian</b>Dua tindakan yang tampak sama kuat? Yang lebih <b>langsung</b> dan <b>menghormati pihak lain</b> biasanya lebih tinggi.</div>'),
    ]),
  ]),
  dict(title='Jenis skenario yang berulang', nav='Jenis skenario', q='Delapan jenis skenario beserta urutannya.', blocks=[
    dict(t='cards', items=[
      dict(id='T1', name='Resep yang bermasalah', when='Obat kontraindikasi atau apoteker keberatan.',
           prompt='<b>Specialty trainee memintamu menulis resep. Kamu sadar obat itu kontraindikasi dengan terapi lain pasien. Ia sudah meninggalkan bangsal.</b>',
           ans='<b>Urutan kunci: E, B, D, C, A.</b> Hubungi dokter yang meminta (E), tanyakan senior lain (B), diskusikan dengan apoteker (D), tolak menulis dan catat (C). Menulis resep tanpa tanggal mulai (A) tetap berbahaya.',
           extra='Resep yang berisiko tidak boleh ditulis. Tetapi menolak saja tanpa komunikasi menyisakan pasien tanpa terapi.'),
      dict(id='T2', name='Rekan yang tidak menyelesaikan tugas', when='Kolega sering di ruang istirahat memegang ponsel.',
           prompt='<b>Rekan FY1 Bashar sering tidak menyelesaikan tugas dan terlihat di ruang istirahat dengan ponselnya.</b>',
           ans='<b>Urutan kunci: D, E, B, C, A.</b> Tanyakan padanya dulu (D), lalu libatkan senior (E). Menutupi pekerjaannya (B) menyembunyikan masalah.',
           extra='Prinsip "bicara langsung dulu, eskalasi kemudian". Tidak peduli (A) paling bawah.'),
      dict(id='T3', name='Kerahasiaan pasien', when='Suami menelepon menanyakan kondisi istri.',
           prompt='<b>Suami Mrs Mathews menelepon. Hasil urin menunjukkan ia hamil. Suaminya tahu ia dirawat karena nyeri perut.</b>',
           ans='<b>Urutan kunci: B, D, A, C, E.</b> Minta izin pasien dulu (B), sampaikan hanya yang sudah diketahui suami (D). Menyebut hasil tes positif (E) membocorkan informasi.',
           extra='Informasi baru milik pasien. Tanpa persetujuan, bagikan hanya yang memang sudah diketahui.'),
      dict(id='T4', name='Kabar buruk dan kejujuran', when='Pasien bertanya langsung tentang diagnosisnya.',
           prompt='<b>Mr Kucera bertanya: "Tolong jujur, apakah kankerku kambuh?" Hasil belum lengkap.</b>',
           ans='<b>Urutan kunci: D, C, E, A, B.</b> Cari hasil dan minta senior menjelaskan (D), jujur bahwa hasil belum lengkap (C). Meyakinkan palsu (B) paling bawah.',
           extra='Jangan memberi kabar yang belum pasti; jangan menenangkan palsu.'),
      dict(id='T5', name='Serah terima yang ditolak', when='Pengganti jaga menolak serah terima.',
           prompt='<b>Selesai jaga malam; rekan penggantimu menolak serah terima pasien gagal ginjal yang perlu tes darah 4 jam lagi.</b>',
           ans='<b>Urutan kunci: B, C, D, E, A.</b> Jelaskan bahwa ia kini bertanggung jawab (B), cari kolega lain (C), tulis instruksi (D), minta perawat mencari dokter (E). Tinggal sendiri (A) paling bawah.',
           extra='Pastikan tugas pasien selesai tanpa membahayakan dirimu (kelelahan) atau melewati jalur resmi.'),
      dict(id='T6', name='Kendala bahasa', when='Pasien tidak bisa berbahasa Inggris, tanpa penerjemah.',
           prompt='<b>Pasien berbahasa Urdu mengalami nyeri bertambah. Tidak ada penerjemah atau keluarga.</b>',
           ans='<b>Urutan kunci: A, C, D, E, B.</b> Minta dokter yang berbahasa Urdu (A), pakai layanan penerjemah (C), tanya senior (D). Menelepon keluarga (E) dan terus mencoba sendiri (B) kurang tepat.',
           extra='Komunikasi harus efektif dan profesional.'),
      dict(id='T7', name='Pasien mabuk yang mengancam (pilih 3)', when='Pasien IGD berisik dan mengancam pasien lain.',
           prompt='<b>Pasien 48 tahun mabuk, berteriak, mengancam pasien lain. Pilih tiga tindakan paling tepat.</b>',
           ans='<b>B, C, G.</b> Panggil keamanan (B), jelaskan perilaku tidak dapat diterima (C), pastikan pasien lain aman (G). Mengancam tidak merawat (F) bukan sikap profesional.',
           extra='Keselamatan orang lain dulu; tetapkan batas tanpa mencabut hak pasien dirawat.'),
      dict(id='T8', name='Instruksi tidak dijalankan (pilih 3)', when='Instruksi perawat malam tidak dilaksanakan dan pasien memburuk.',
           prompt='<b>Instruksi tertulis tentang perubahan urin output tidak diikuti; pasien memburuk lalu diterapi. Pilih tiga tindakan paling tepat.</b>',
           ans='<b>A, C, E.</b> Beri tahu kepala perawat (A), beri tahu senior medis (C), cari tahu apakah perawat tahu instruksinya (E).',
           extra='Jalur pelaporan formal dan pencarian fakta, bukan menghukum sendiri.'),
    ]),
  ]),
  dict(title='Gaya soal tiap kampus', nav='Gaya tiap kampus', q='SJT khusus UGM.', blocks=[
    dict(t='campus', items=dict(
      UGM='<b>UGM</b> (89 soal tercatat, 74 unik): SJT gaya UK. Bagian 1: urutkan lima tindakan; bagian 2: pilih tiga dari delapan. Ada skor parsial, tanpa nilai negatif.',
      UI='<b>SIMAK KKI</b> tidak memuat SJT di bank ini.',
      UNAIR='<b>TPA IUP</b> tidak memuat SJT di bank ini.')),
    dict(t='box', k='ujian', label='Strategi waktu', h='Sekitar 90 detik per skenario urutkan, 90 detik per pilih tiga. Selalu isi semua; tidak ada nilai negatif.'),
  ]),
  dict(title='Jebakan, ringkasan, dan kartu', nav='Jebakan dan kartu', blocks=[
    dict(t='box', k='jebak', label='Jebakan 1', h='<b>Menjawab sebagai tokoh film.</b> Jawab sebagai FY1 yang realistis, bukan sebagai penyelamat tunggal.'),
    dict(t='box', k='jebak', label='Jebakan 2', h='<b>Langsung melapor tanpa bicara.</b> Untuk rekan, biasanya bicara dulu, lalu eskalasi.'),
    dict(t='box', k='jebak', label='Jebakan 3', h='<b>Menunda tindakan yang aman.</b> Kalau pasien terancam, jangan menunggu pagi.'),
    dict(t='box', k='jebak', label='Jebakan 4', h='<b>Melanggar kerahasiaan demi "membantu".</b> Izin pasien dulu.'),
    dict(t='box', k='jebak', label='Jebakan 5', h='<b>Salah baca "paling tepat" dan "paling tidak tepat".</b> Cek arah urutan.'),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Ringkasan</h3>'),
    dict(t='list', items=['Keselamatan pasien dulu; bertindak sesuai kompetensi.','Jujur tentang proses; jangan memberi kabar yang belum pasti.','Kerahasiaan: izin pasien dulu.','Rekan: bicara langsung dulu, eskalasi kemudian.','Pilih tiga: aman, jujur, eskalasi.']),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Kartu (ketuk untuk membalik)</h3>'),
    dict(t='flash', items=[
      ['Skor urutan SJT','4 − |selisih urutan|, maksimal 20.'],
      ['Skor pilih tiga','4 per pilihan benar, maksimal 12.'],
      ['Prioritas pertama','Keselamatan pasien.'],
      ['Masalah rekan kerja','Bicara langsung dulu, eskalasi bila perlu.'],
      ['Kabar buruk yang belum pasti','Jangan disampaikan; libatkan senior.'],
      ['Keluarga bertanya tentang pasien','Minta izin pasien dulu.']]),
  ]),
 ],
 quiz=QUIZ,
)
