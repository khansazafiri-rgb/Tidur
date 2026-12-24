from tf import *
import json, re, os
ROWS = [[str(r[0]), str(r[1]), (str(r[2]) if r[2] is not None else '—'), str(r[3])] for r in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'elpt_table.json')))]

CH = dict(
 id='T1', title=L('TOEFL/ELPT: Format, Strategi Umum, dan Skor', 'TOEFL/ELPT: Format, General Strategies, and Score'), unit='TOEFL',
 tagline=L('mulai dari sini: apa yang diuji, bagaimana mengatur waktu, cara menaksir skor', 'start here: what is tested, how to manage time, how to estimate your score'),
 widgets=['skor'], bank_drop=[],
 note=L('Ringkasan format dan strategi disusun STRIKE dari modul ELPT Level 1 (Pusat Bahasa UNAIR) dan panduan Structure & Written Expression. Tabel konversi skor adalah tabel ELPT UNAIR dari modul itu; skor tes resmi lain (mis. TOEFL ITP) memakai tabel konversinya sendiri, jadi anggap hasilnya sebagai <b>taksiran latihan</b>.',
        'The format and strategy summary was compiled by STRIKE from the ELPT Level 1 module (UNAIR Language Center) and the Structure & Written Expression guide. The score table is the UNAIR ELPT table from that module; other official tests (e.g. TOEFL ITP) use their own conversion tables, so treat the result as a <b>practice estimate</b>.'),
 sections=[
  dict(title=L('Kasus pembuka: tiga bagian, tiga cara berpikir', 'Opening case: three sections, three ways of thinking'), nav=L('Kasus pembuka','Opening case'), blocks=[
    Z('Bayangkan','Imagine','Tes ini punya <b>tiga bagian</b>: Listening, Structure (&amp; Written Expression), dan Reading. Setiap bagian memakai kemampuan yang berbeda. Listening melatih <b>telinga</b>, Structure melatih <b>aturan</b>, Reading melatih <b>mata yang mencari</b>. Kalau kamu tahu apa yang diuji, kamu tahu apa yang dilatih.','The test has <b>three sections</b>: Listening, Structure (&amp; Written Expression), and Reading. Each uses a different skill. Listening trains the <b>ear</b>, Structure trains <b>rules</b>, Reading trains the <b>searching eye</b>. If you know what is tested, you know what to practise.'),
    TB('Menurut tabel konversi ELPT, berapa jumlah soal maksimum pada bagian <b>Structure</b>?', ['30','40','50','60'], 1,
       'Tabel konversi memuat nilai Structure hanya sampai <b>40 benar</b>. Listening dan Reading memuat sampai 50 soal. Panduan Structure juga menyebut 40 soal dalam 25 menit.',
       'The conversion table lists Structure scores only up to <b>40 correct</b>. Listening and Reading go up to 50 questions. The Structure guide also states 40 questions in 25 minutes.'),
  ]),
  dict(title=L('Dari nol: apa isi tiap bagian', 'From zero: what each section contains'), nav=L('Dari nol','From zero'), blocks=[
    dict(t='table', title=L('Peta tiga bagian','Map of the three sections'), mask=[1,2], head=[L('Bagian','Section'), L('Jumlah soal','Number of questions'), L('Yang diuji','What is tested'), L('Bab STRIKE','STRIKE chapter')], rows=[
      ['Listening','50',L('Bagian A: percakapan pendek · B: percakapan panjang · C: ceramah. Rekaman diputar sekali.','Part A: short conversations · B: long conversations · C: talks. The recording plays once.'),'T6'],
      ['Structure & Written Expression','40',L('Soal 1–15: melengkapi kalimat (satu bagian kosong). Soal 16–40: memilih bagian yang salah (empat bagian digarisbawahi).','Questions 1–15: complete the sentence (one blank). Questions 16–40: choose the incorrect part (four underlined parts).'),'T2, T3, T4'],
      ['Reading','50',L('Bacaan dan soal pemahaman + kosakata dalam konteks.','Passages with comprehension and vocabulary-in-context questions.'),'T5, E1']]),
    BX('intuisi','Bagian Structure adalah yang paling bisa <b>dilatih dengan aturan</b>. Jumlah pola kesalahan yang diuji terbatas (60 skill pada modul ELPT), jadi latihan terarah menaikkan skor lebih cepat daripada menambah kosakata.','The Structure section is the most <b>trainable by rules</b>. The number of error patterns tested is limited (60 skills in the ELPT module), so targeted practice raises your score faster than adding vocabulary.'),
  ]),
  dict(title=L('Alat: penaksir skor ELPT', 'Tool: ELPT score estimator'), nav=L('Penaksir skor','Score estimator'), q=L('Masukkan jumlah benar tiap bagian, lihat skor konversinya.','Enter the number correct in each section and see the converted score.'), blocks=[
    dict(t='widget', name='skor'),
    BX('ujian','Rumus dari modul: <b>(skor Listening + skor Structure + skor Reading) ÷ 3 × 10</b>. Contoh modul: 27 → 49, 29 → 53, 37 → 53, jadi (49 + 53 + 53) ÷ 3 × 10 ≈ <b>517</b>. Perhatikan bahwa jawaban kosong dihitung salah, jadi <b>selalu menebak</b>.','The module\'s formula: <b>(Listening + Structure + Reading converted scores) ÷ 3 × 10</b>. The module\'s example: 27 → 49, 29 → 53, 37 → 53, so (49 + 53 + 53) ÷ 3 × 10 ≈ <b>517</b>. Note that blank answers count as wrong, so <b>always guess</b>.'),
    dict(t='table', title=L('Tabel konversi ELPT (dari modul ELPT Level 1)','ELPT conversion table (from the ELPT Level 1 module)'), head=[L('Benar','Correct'),'Listening','Structure','Reading'], rows=ROWS),
  ]),
  dict(title=L('Strategi umum (semua bagian)', 'General strategies (all sections)'), nav=L('Strategi umum','General strategies'), blocks=[
    dict(t='stepper', steps=[
      dict(t=L('1. Atur waktu dengan cermat','1. Use your time wisely'), h=L('Tes ini dibatasi waktu. Bekerjalah cepat dan efisien. Bawa jam tangan supaya bisa memantau waktu.','The test is timed. Work quickly and efficiently. Bring a watch so you can track your time.')),
      dict(t=L('2. Jangan membaca arahan','2. Do not read the directions'), h=L('Arahan tiap bagian selalu sama. Hafalkan sebelum hari ujian; saat diizinkan, langsung kerjakan soal.','The directions for each section are always the same. Learn them beforehand; when permitted, go straight to the questions.')),
      dict(t=L('3. Kalau tidak tahu, TEBAK','3. If you do not know, GUESS'), h=L('Tidak ada penalti untuk tebakan salah. Peluang benar 25%. Jawaban kosong dihitung salah dan menurunkan skor.','There is no penalty for a wrong guess. You have a 25% chance. Blank answers count as wrong and lower your score.')),
      dict(t=L('4. Isi lembar jawaban dengan teliti','4. Mark your answer sheet carefully'), h=L('Ikuti posisimu di lembar jawaban dengan jari agar nomornya tidak tertukar. Hitamkan bulatan sepenuhnya; kalau mengganti jawaban, hapus sampai bersih.','Follow your place on the answer sheet with a finger so numbers do not get mixed up. Fill the circle completely; if you change an answer, erase it completely.')),
      dict(t=L('5. Jangan menulis di buku soal','5. Do not write in the test booklet'), h=L('Kamu tidak boleh menandai buku soal selama ujian.','You may not mark the test booklet during the test.')),
      dict(t=L('6. Malam sebelumnya, istirahat','6. Relax the night before'), h=L('Jangan belajar serius malam sebelum ujian. Tidur lebih awal supaya optimal.','Do not study seriously the night before. Go to bed early so you are at your best.')),
      dict(t=L('7. Makan sebelum ujian','7. Eat before the test'), h=L('Ujian ini panjang. Makan sesuatu yang cukup membantu fokus dan konsentrasi.','The test is long. Eating something substantial beforehand helps focus and concentration.')),
      dict(t=L('8. Datang lebih awal','8. Arrive early'), h=L('Peserta yang terlambat tidak diizinkan mengikuti ujian.','Late arrivals are not allowed to take the test.'))]),
  ]),
  dict(title=L('Strategi waktu untuk Structure', 'Time strategy for Structure'), nav=L('Strategi Structure','Structure strategy'), blocks=[
    Z('Dari nol','From zero','Bagian Structure terdiri atas dua jenis soal. <b>Soal 1–15 (Structure)</b>: kalimat dengan bagian yang diganti kosong, pilih jawaban yang melengkapi kalimat dengan tata bahasa benar. <b>Soal 16–40 (Written Expression)</b>: kalimat dengan empat bagian bergaris bawah, pilih bagian yang <b>tidak benar</b>. Waktunya 25 menit untuk 40 soal.','The Structure section has two question types. <b>Questions 1–15 (Structure)</b>: a sentence with a part replaced by a blank; choose the answer that completes it grammatically. <b>Questions 16–40 (Written Expression)</b>: a sentence with four underlined parts; choose the part that is <b>not correct</b>. You have 25 minutes for 40 questions.'),
    dict(t='table', title=L('Urutan pengerjaan yang disarankan','Suggested order of work'), mask=[1], head=[L('Langkah','Step'), L('Apa yang dilakukan','What to do')], rows=[
      ['1', L('Mulai dari soal 1–15. Soal 1–5 paling mudah; soal 11–15 paling sulit. Jangan terlalu lama di 11–15.','Start with questions 1–15. Questions 1–5 are easiest; 11–15 are hardest. Do not spend too long on 11–15.')],
      ['2', L('Lanjut ke soal 16–40. Soal 16–20 paling mudah; soal 36–40 paling sulit. Jangan terlalu lama di 36–40.','Continue with questions 16–40. Questions 16–20 are easiest; 36–40 are hardest. Do not spend too long on 36–40.')],
      ['3', L('Kalau masih ada waktu, kembali ke soal 11–15 dan habiskan waktu di situ.','If time remains, return to questions 11–15 and spend the time there.')],
      ['4', L('Jangan biarkan satu pun jawaban kosong.','Never leave an answer blank.')]]),
    BX('jebak','<b>Kesalahan umum:</b> menghabiskan 90 detik pada satu soal sulit sementara soal mudah di belakangnya belum disentuh. Tanda tangan skor tinggi di Structure adalah <b>kecepatan pada soal mudah</b>, bukan keberanian pada soal sulit.','<b>A common mistake:</b> spending 90 seconds on one hard question while easier ones behind it remain untouched. The signature of a high Structure score is <b>speed on easy questions</b>, not courage on hard ones.'),
  ]),
  dict(title=L('Peta bab dan kartu hafalan', 'Chapter map and memory cards'), nav=L('Peta dan kartu','Map and cards'), blocks=[
    dict(t='table', title=L('Mau melatih apa? Buka bab ini','What to practise? Open this chapter'), head=[L('Tujuan','Goal'), L('Bab','Chapter')], rows=[
      [L('Aturan kalimat, klausa, inversi (skill 1–19)','Sentence rules, clauses, inversion (skills 1–19)'),'T2'],[L('Kesepakatan, paralel, kata kerja, pasif (skill 20–38)','Agreement, parallelism, verbs, passive (skills 20–38)'),'T3'],[L('Kata benda, kata ganti, sifat, artikel, kata depan (skill 39–60)','Nouns, pronouns, adjectives, articles, prepositions (skills 39–60)'),'T4'],
      [L('Reading (13 skill)','Reading (13 skills)'),'T5 + E1'],[L('Listening (27 strategi)','Listening (27 strategies)'),'T6'],[L('Soal Structure dari bank UI dan UNAIR','Structure items from the UI and UNAIR banks'),'E2']]),
    CAMPUS('UI: bagian English memuat Structure &amp; Written Expression dan Reading. Mulai dari T2–T4, lalu E2.','UI: the English part includes Structure &amp; Written Expression and Reading. Start with T2–T4, then E2.',
           'UNAIR: ELPT (Pusat Bahasa) memuat Listening, Structure, dan Reading. Gunakan semua bab TOEFL; tabel skor di atas berasal dari modul ELPT.','UNAIR: the ELPT (Language Center) has Listening, Structure, and Reading. Use all the TOEFL chapters; the score table above comes from the ELPT module.'),
    dict(t='flash', items=[
      [L('Berapa soal tiap bagian?','How many questions per section?'), L('Listening 50 · Structure 40 · Reading 50.','Listening 50 · Structure 40 · Reading 50.')],
      [L('Rumus skor total','Total score formula'), L('(L + S + R) ÷ 3 × 10, memakai skor konversi.','(L + S + R) ÷ 3 × 10, using converted scores.')],
      [L('Jawaban kosong?','Blank answers?'), L('Dihitung salah. Selalu tebak.','Counted wrong. Always guess.')],
      [L('Soal Structure paling mudah','Easiest Structure items'), L('1–5 dan 16–20.','1–5 and 16–20.')],
      [L('Soal Structure paling sulit','Hardest Structure items'), L('11–15 dan 36–40.','11–15 and 36–40.')],
      [L('Waktu Structure','Structure time'), L('25 menit untuk 40 soal.','25 minutes for 40 questions.')]]),
  ]),
 ],
 quiz=[
  Q('<b>A student gets 27 correct in Listening, 29 in Structure, and 37 in Reading. According to the ELPT table, the estimated total score is about</b>',['480','500','517','550'],2,'Skor konversi 49, 53, 53 → (49 + 53 + 53) ÷ 3 × 10 ≈ 517 (contoh di modul).','Converted scores 49, 53, 53 → (49 + 53 + 53) ÷ 3 × 10 ≈ 517 (the module\'s example).','K1','mudah'),
  Q('<b>A student gets 30 correct in each of the three sections. According to the ELPT table, the estimated total score is</b>',['480','510','540','570'],1,'30 benar → Listening 51, Structure 54, Reading 48 → (51 + 54 + 48) ÷ 3 × 10 = 510.','30 correct → Listening 51, Structure 54, Reading 48 → (51 + 54 + 48) ÷ 3 × 10 = 510.','K1','sedang'),
  Q('<b>You do not know the answer to a question and there is no penalty for wrong answers. The best strategy is to</b>',['leave it blank','guess','skip the section','write the question number'],1,'Tidak ada penalti; jawaban kosong dihitung salah, jadi menebak selalu lebih baik.','There is no penalty; blank answers count as wrong, so guessing is always better.','K1','mudah'),
  Q('<b>Which Structure questions are usually the hardest in the first part?</b>',['1–5','6–10','11–15','They are all equally hard'],2,'Soal 1–5 paling mudah dan 11–15 paling sulit; kerjakan 11–15 terakhir kalau ada waktu.','Questions 1–5 are easiest and 11–15 hardest; do 11–15 last if time remains.','K1','mudah'),
  Q('<b>In the Written Expression part, your task is to</b>',['complete a sentence with one blank','choose the underlined part that is not correct','find the main idea','listen for the second line'],1,'Soal 16–40: empat bagian bergaris bawah, pilih yang <b>tidak benar</b>.','Questions 16–40: four underlined parts, choose the one that is <b>not correct</b>.','K1','mudah'),
  Q('<b>The night before the test, the module recommends that you</b>',['study until late','relax and go to bed early','skip dinner','take a practice test'],1,'Istirahat dan tidur lebih awal.','Relax and go to bed early.','K1','mudah'),
  Q('<b>You have 40 Structure questions and 25 minutes. The best order of work is</b>',['1–15, then 16–40, then return to 11–15','40 down to 1','only the hard ones','16–40, then guess 1–15'],0,'Kerjakan 1–15 lalu 16–40; kembali ke 11–15 kalau ada waktu.','Do 1–15, then 16–40; go back to 11–15 if time remains.','K1','sedang'),
 ],
)
