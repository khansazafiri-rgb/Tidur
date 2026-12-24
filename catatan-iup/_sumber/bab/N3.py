from _n3_data import PATS, QS

def seqitems(a): return a

CH = dict(
 id='N3', title='Barisan & Pola Bilangan', unit='Numerik', tagline='deret angka dan huruf',
 widgets=['detective'],
 note='Soal UNAIR bertanda ⚠️ berasal dari file tanpa kunci; jawabannya kami hitung dan periksa dengan kode. Soal pola yang berupa gambar (segitiga, lingkaran, matriks) belum masuk bank dan akan dibahas di bab Figural.',
 sections=[
  dict(title='Kasus pembuka: satu baris, 45 detik', nav='Kasus pembuka', blocks=[
    dict(t='zero', label='Bayangkan', h='Di ruang ujian, soalnya cuma satu baris, tanpa cerita dan tanpa gambar. Kamu punya sekitar 45 detik.'),
    dict(t='tebak', seq=['3','6','12','24','?'], prompt='', options=['40','42','48','36'], correct=2,
         ok='Tepat, <b>48</b>. ', bad='Belum tepat; jawabannya <b>48</b>. ',
         fb='Coba lihat: 6−3 = 3, 12−6 = 6, 24−12 = 12. Selisihnya tidak tetap, tetapi tiap angka dikali 2. Tanpa sadar kamu baru saja menjalankan langkah 1 (cek selisih), langkah 3 (cek rasio), lalu menebak aturan. Itulah yang akan kita latih sampai otomatis.'),
  ]),
  dict(title='Dari nol: apa sebenarnya "pola bilangan"?', nav='Dari nol', q='Kenapa angka-angka itu bisa ditebak, padahal tidak ada kalimat penjelasnya?', blocks=[
    dict(t='zero', h='Sebuah [[barisan|Barisan: daftar angka yang disusun berurutan mengikuti satu aturan.]] adalah daftar angka yang dibuat dengan sebuah aturan, seperti resep. Kalau kamu tahu resepnya, angka berikutnya otomatis ketahuan. Soal pola bilangan menyembunyikan resepnya. Tugasmu: jadi detektif yang menebak resep dari bekasnya.'),
    dict(t='html', h='Beberapa istilah yang akan sering muncul (ketuk yang bergaris titik-titik):'),
    dict(t='list', items=[
      'Setiap angka disebut [[suku|Suku: satu angka dalam barisan. Suku ke-1 ditulis U1, suku ke-2 ditulis U2, dan seterusnya.]].',
      'Selisih antar suku tetangga disebut [[beda|Beda (selisih): suku berikutnya dikurangi suku sebelumnya. Contoh: 5, 8, 11 punya beda 3.]].',
      'Kalau yang tetap itu hasil bagi tetangga, namanya [[rasio|Rasio: suku berikutnya dibagi suku sebelumnya. Contoh: 3, 6, 12 punya rasio 2.]].',
      'Pola yang tampak seperti dua barisan bergantian disebut pola [[bergantian|Suku ganjil (ke-1, 3, 5…) membentuk satu barisan, suku genap (ke-2, 4, 6…) membentuk barisan lain.]].']),
    dict(t='box', k='intuisi', h='Dua barisan paling dasar: <b>tangga biasa</b> (naik tiap langkah dengan tinggi yang sama, selisih tetap) dan <b>tangga yang makin lama makin tinggi anak tangganya</b> (selisih ikut membesar). Hampir semua soal adalah variasi dari dua tangga ini, ditambah satu trik: dua tangga yang berjalan bergantian.'),
    dict(t='reveal', q='Barisan 5, 8, 11, 14: berapa bedanya?', a='3, karena 8−5 = 11−8 = 14−11 = 3. Suku berikutnya = 14 + 3 = <b>17</b>.'),
  ]),
  dict(title='Alat detektif: bedah deret apa saja', nav='Detektif Pola', q='Ketik deret apa pun (angka atau huruf), lalu lihat bagaimana selisih dan pola-polanya terbongkar.', blocks=[
    dict(t='widget', name='detective'),
    dict(t='box', k='ujian', h='Alat ini hanya untuk latihan. Di ruang ujian kamu mengerjakannya di kepala atau di tepi kertas, jadi tujuan akhirnya adalah membiasakan matamu melihat baris "selisih" tanpa alat.'),
  ]),
  dict(title='Rantai berpikir: 5 langkah, selalu urut', nav='Rantai 5 langkah', q='Bagaimana urutan memeriksanya supaya tidak bingung memulai dari mana?', blocks=[
    dict(t='stepper', steps=[
      dict(t='Langkah 1 · Tulis selisih antar suku', h='<p>Tulis tanda di antara angka dan hitung selisihnya. Ini paling cepat dan paling sering cukup.</p><div class="seq mono"><span>5</span><span>8</span><span>11</span><span>14</span></div><p class="mono">+3 &nbsp;+3 &nbsp;+3 → selisih tetap, selesai.</p><div class="box k-intuisi"><b class="t">Kenapa</b>Selisih adalah "kecepatan naik". Kalau kecepatannya konstan, barisannya paling sederhana.</div>'),
      dict(t='Langkah 2 · Selisih tidak tetap? Hitung selisih dari selisihnya', h='<div class="seq mono"><span>−1</span><span>0</span><span>2</span><span>5</span><span>9</span><span>14</span></div><p class="mono">selisih: 1, 2, 3, 4, 5 → naik 1 tiap langkah, jadi selisih berikutnya 6, suku berikutnya 14+6 = 20.</p><div class="box k-intuisi"><b class="t">Kenapa</b>Kalau "kecepatan" ikut berubah dengan teratur, ada "percepatan" tetap di baliknya.</div>'),
      dict(t='Langkah 3 · Lonjakan besar? Coba rasio (kali atau bagi)', h='<div class="seq mono"><span>3</span><span>6</span><span>12</span><span>24</span></div><p class="mono">selisih 3, 6, 12 (ikut berlipat) → bagi tetangga: ×2 tetap.</p><div class="box k-intuisi"><b class="t">Kenapa</b>Selisih yang ikut berlipat dua adalah tanda barisannya berlipat dua (geometri).</div>'),
      dict(t='Langkah 4 · Naik-turun atau ada angka berulang? Pisahkan posisi ganjil dan genap', h='<div class="seq mono"><span class="hi">21</span><span>9</span><span class="hi">21</span><span>11</span><span class="hi">21</span><span>13</span></div><p class="mono">ganjil: 21, 21, 21 &nbsp;|&nbsp; genap: 9, 11, 13 (+2)</p><div class="box k-intuisi"><b class="t">Kenapa</b>Soal yang selisihnya tampak kacau sering adalah dua barisan sederhana yang disusun selang-seling.</div>'),
      dict(t='Langkah 5 · Masih buntu? Cek kandidat khusus', h='<ul class="t"><li>Jumlah dua suku sebelumnya (Fibonacci): 1, 1, 2, 3, 5, 8</li><li>Pangkat: kuadrat, kubik, atau n³−1</li><li>Kali lalu ± bergantian: ×3+1, ×3−1</li><li>Huruf: ubah ke angka (A=1 … Z=26), lalu ulangi langkah 1–4</li></ul><div class="box k-jebak"><b class="t">Jebakan</b>Jangan lompat ke langkah 5 sebelum langkah 1–4 benar-benar kamu coba. Kandidat khusus jarang dan menggoda untuk dipaksakan.</div>'),
    ]),
  ]),
  dict(title='9 jenis pola yang berulang di soal asli', nav='9 jenis pola', q='Setiap kartu: kapan harus curiga, lalu tebak dulu sebelum membuka jawaban. Semua contoh diambil dari soal UGM, UI, dan UNAIR di bank kita.', blocks=[
    dict(t='cards', items=[dict(id=p['id'], name=p['name'], when=p['when'], seq=p['seq'], ask=p.get('ask','angka berikutnya?'), ans=p['ans'], extra=p.get('extra')) for p in PATS]),
  ]),
  dict(title='Daftar hafalan: angka yang harus kamu kenal', nav='Daftar hafalan', q='Kenapa perlu dihafal? Karena mengenali 169 sebagai 13² memakan 1 detik, sedangkan menebaknya bisa memakan 30 detik.', blocks=[
    dict(t='table', title='Kuadrat dan kubik', mask=True, head=['n']+[str(i) for i in range(1,16)],
         rows=[['n²']+[str(i*i) for i in range(1,16)], ['n³']+[str(i**3) for i in range(1,11)]+['','','','','']]),
    dict(t='table', title='Bilangan prima di bawah 100', rows=[['2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97']]),
    dict(t='table', title='Huruf dan posisinya (A–M)', mask=True, head=['Huruf']+list('ABCDEFGHIJKLM'), rows=[['Posisi']+[str(i) for i in range(1,14)]]),
    dict(t='table', title='Huruf dan posisinya (N–Z)', mask=True, head=['Huruf']+list('NOPQRSTUVWXYZ'), rows=[['Posisi']+[str(i) for i in range(14,27)]]),
    dict(t='box', k='ujian', h='Deret huruf soal UI (misalnya BCB, DED, FGF, HIH) dan deret UNAIR sering memakai posisi huruf. Hafalkan setidaknya A=1, E=5, J=10, O=15, T=20, Z=26 sebagai patokan.'),
  ]),
  dict(title='Gaya soal tiap kampus', nav='Gaya tiap kampus', q='Konsepnya sama, tetapi cara bertanya dan jebakannya berbeda.', blocks=[
    dict(t='campus', items=dict(
      UGM='<b>GMST / TPA.</b> Deret angka murni, pilihan A–E. Banyak soal meminta <b>dua titik</b> sekaligus (…, …), jadi jawabannya berupa pasangan angka. Pola yang sering muncul dalam sampel: dua barisan bergantian, selisih bergantian, dan jumlah dua suku.',
      UI='<b>SIMAK KKI.</b> Selain deret angka ada <b>deret huruf</b>, kode huruf-angka (misalnya ZA5, Y4B, XC6, W3D), pola dalam tabel/matriks, dan soal deret aritmetika di Basic Mathematics. Beberapa soal bergambar.',
      UNAIR='<b>TPA IUP dan Matematika IUP.</b> Banyak soal <b>"pilih angka yang salah"</b> (odd one out), deret dengan dua titik, deret huruf, dan pola dalam gambar segitiga atau lingkaran (masuk bab Figural). Pilihan A–D atau A–E.')),
    dict(t='box', k='ujian', label='Kotak ujian: strategi waktu', h='Target 45–60 detik per soal. Kalau sudah 30 detik dan langkah 1–4 belum menemukan apa-apa, tandai soalnya, lanjut ke berikutnya, kembali di akhir. Kalau jawabannya berupa pasangan, kerjakan satu titik dulu lalu coret pilihan yang tidak cocok.'),
  ]),
  dict(title='Jebakan, ringkasan, dan kartu hafalan', nav='Jebakan dan kartu', blocks=[
    dict(t='box', k='jebak', label='Jebakan 1', h='Yakin setelah menghitung hanya 2 selisih. Hitung minimal 3 selisih sebelum memutuskan "selisih tetap".'),
    dict(t='box', k='jebak', label='Jebakan 2', h='Lupa mengecek pola bergantian. Kalau satu angka muncul berulang, hampir pasti ada dua barisan.'),
    dict(t='box', k='jebak', label='Jebakan 3', h='Salah posisi. Tandai nomor di atas tiap angka (1, 2, 3, …) sebelum memutuskan suku berikutnya ganjil atau genap.'),
    dict(t='box', k='jebak', label='Jebakan 4', h='Soal dua titik: pengecoh biasanya pasangan yang benar di titik pertama tetapi salah di titik kedua. Hitung kedua titiknya.'),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Ringkasan</h3>'),
    dict(t='list', items=['Mulai dari selisih; kalau tidak tetap, selisih dari selisih.','Lonjakan besar → rasio atau operasi kali.','Naik-turun atau angka berulang → pisah ganjil dan genap.','Huruf → ubah ke angka dulu.','Pertanyaan "pilih yang salah" → cari aturan yang dipatuhi angka-angka lainnya.']),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Kartu (ketuk untuk membalik)</h3>'),
    dict(t='flash', items=[
      ['Selisih tetap vs. bertingkat?','Tetap: selisih sama semua. Bertingkat: selisihnya sendiri membentuk barisan (selisih dari selisih tetap).'],
      ['Satu angka muncul berulang. Curiga apa?','Dua barisan bergantian, atau angka tetap tiap 3 suku. Pisahkan posisi ganjil dan genap.'],
      ['Pola Fibonacci','Setiap suku = jumlah dua suku sebelumnya: 1, 1, 2, 3, 5, 8, 13, 21, 34.'],
      ['Huruf di deret','Ubah ke angka (A=1 … Z=26), selesaikan sebagai deret angka, ubah balik ke huruf.'],
      ['Soal "angka yang salah"','Cari aturan yang dipatuhi hampir semua angka (prima, kuadrat, n(n+1)); yang melanggar adalah jawabannya.'],
      ['Operasi ×a ± b bergantian','Contoh 1, 4, 11, 34, 101: ×3+1, ×3−1, ×3+1, ×3−1 → ×3+1 lagi = 304.']]),
  ]),
 ],
 quiz=[dict(u=q['u'], src=q['src'], lvl=q['lvl'], t=q['t'], tag=q['tag'], seq=q['q'], ask=q['ask'], o=q['o'], a=q['a'], e=q['e'], warn=q.get('warn')) for q in QS],
)
