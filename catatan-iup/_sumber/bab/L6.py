import random
from pick import Qi, own

# ---------- generator gambar kecil (SVG) ----------
def S(inner, w=54):
    return f'<svg viewBox="0 0 60 60" width="{w}" height="{w}" style="background:#fff;border:1px solid #E7DAC0;border-radius:8px;vertical-align:middle;margin:2px">{inner}</svg>'
ST = 'stroke="#2B2B2B" stroke-width="2.4" stroke-linejoin="round"'
FILL, NONE = '#F6CE8D', '#FFFFFF'
FP = 'M18,10 H44 V19 H27 V28 H40 V37 H27 V52 H18 Z'
def Fg(rot=0, mirror=False):
    sx = -1 if mirror else 1
    return S(f'<g transform="translate(30 30) rotate({rot}) scale({sx} 1) translate(-30 -30)"><path d="{FP}" fill="{FILL}" {ST}/><circle cx="21" cy="14" r="2.2" fill="#D93A3A"/></g>')
def tri(rot=0, fill=FILL, sc=1):
    return S(f'<polygon points="30,12 48,46 12,46" fill="{fill}" {ST} transform="translate(30 30) rotate({rot}) scale({sc}) translate(-30 -30)"/>')
def circ(fill=FILL, r=16): return S(f'<circle cx="30" cy="30" r="{r}" fill="{fill}" {ST}/>')
def sq(fill=FILL, r=15): return S(f'<rect x="{30-r}" y="{30-r}" width="{2*r}" height="{2*r}" fill="{fill}" {ST}/>')
def dia(fill=FILL): return S(f'<polygon points="30,10 50,30 30,50 10,30" fill="{fill}" {ST}/>')
def penta(fill=FILL): return S(f'<polygon points="30,9 50,24 42,49 18,49 10,24" fill="{fill}" {ST}/>')
def hexa(fill=FILL): return S(f'<polygon points="18,12 42,12 52,30 42,48 18,48 8,30" fill="{fill}" {ST}/>')
POS = [(15,15),(30,15),(45,15),(15,30),(30,30),(45,30),(15,45),(30,45),(45,45)]
def dots(n, col='#E8830C'):
    order = [4,0,8,2,6,1,7,3,5]
    return S(''.join(f'<circle cx="{POS[k][0]}" cy="{POS[k][1]}" r="5.5" fill="{col}"/>' for k in order[:n]))
def cell(i):
    q = [(6,6),(32,6),(32,32),(6,32)]
    r = ''.join(f'<rect x="{x}" y="{y}" width="22" height="22" fill="{"#E8830C" if k==i else "#fff"}" {ST}/>' for k,(x,y) in enumerate(q))
    return S(r)
def multi(shape, n):
    f = {'c': lambda x: f'<circle cx="{x[0]}" cy="{x[1]}" r="5.5" fill="{FILL}" {ST}/>', 's': lambda x: f'<rect x="{x[0]-5.5}" y="{x[1]-5.5}" width="11" height="11" fill="{FILL}" {ST}/>'}[shape]
    return S(''.join(f(POS[k]) for k in [4,0,8,2,6,1,7,3,5][:n]))
ARROW = lambda: ''
def seq(*frames): return ''.join(frames) + S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>')
def shuffled(correct, wrong, seed):
    opts = [correct] + list(wrong)
    rnd = random.Random(seed); rnd.shuffle(opts)
    return opts, opts.index(correct)

def item(q, correct, wrong, seed, e, tag, lvl='sedang', t=60):
    opts, a = shuffled(correct, wrong, seed)
    return own(q, opts, a, e, tag, lvl, t)

ITEMS = [
 item('<b>Deret gambar.</b> Bentuk berikutnya?<div>' + seq(Fg(0), Fg(90), Fg(180), Fg(270)) + '</div>', Fg(0), [Fg(90), Fg(0, True), Fg(180, True), Fg(270)], 1,
      'Bentuk F diputar 90° searah jarum jam tiap langkah: 0°, 90°, 180°, 270°, lalu kembali ke 0° (360°). Pilihan bercermin tidak mungkin dihasilkan oleh putaran.', 'T1', 'mudah', 45),
 item('<b>Deret gambar.</b> Berapa titik pada gambar berikutnya?<div>' + seq(dots(1), dots(2), dots(3), dots(4)) + '</div>', dots(5), [dots(4), dots(6), dots(3), dots(2)], 2,
      'Banyak titik naik 1 tiap langkah: 1, 2, 3, 4, jadi 5.', 'T1', 'mudah', 30),
 item('<b>Deret gambar.</b> Kotak yang diarsir berpindah searah jarum jam. Gambar berikutnya?<div>' + seq(cell(0), cell(1), cell(2)) + '</div>', cell(3), [cell(0), cell(1), cell(2)], 3,
      'Arsiran berpindah kiri-atas → kanan-atas → kanan-bawah → kiri-bawah. Berikutnya kiri-bawah.', 'T1', 'mudah', 30),
 item('<b>Deret gambar.</b> Bentuk bergantian dan jumlahnya bertambah satu. Gambar berikutnya?<div>' + seq(multi('c',1), multi('s',2), multi('c',3), multi('s',4)) + '</div>', multi('c',5), [multi('s',5), multi('c',4), multi('c',6), multi('s',3)], 4,
      'Dua aturan sekaligus: bentuk bergantian (lingkaran, persegi, …) dan jumlah naik 1. Berikutnya 5 lingkaran.', 'T1', 'sedang', 60),
 item('<b>Matriks 3 × 3.</b> Gambar yang melengkapi kotak kosong?<div>' + circ()+sq()+tri() + '<br>' + sq()+tri()+circ() + '<br>' + tri()+circ()+S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>') + '</div>', sq(), [circ(), tri(), dia(), penta()], 5,
      'Tiap baris dan tiap kolom berisi lingkaran, persegi, dan segitiga masing-masing satu kali. Baris ketiga sudah punya segitiga dan lingkaran, jadi yang kurang persegi.', 'T2', 'sedang', 60),
 item('<b>Matriks berhitung.</b> Pada tiap baris, titik di kotak pertama + kedua = kotak ketiga. Gambar yang melengkapi?<div>' + dots(1)+dots(2)+dots(3) + '<br>' + dots(2)+dots(2)+dots(4) + '<br>' + dots(3)+dots(1)+S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>') + '</div>', dots(4), [dots(3), dots(5), dots(2), dots(6)], 6,
      'Baris 1: 1 + 2 = 3. Baris 2: 2 + 2 = 4. Baris 3: 3 + 1 = 4.', 'T2', 'sedang', 60),
 item('<b>Gambar yang berbeda.</b> Empat gambar adalah putaran dari bentuk yang sama; satu adalah bayangan cermin. Yang mana?<div>' + Fg(0)+Fg(90)+Fg(180)+Fg(270,True)+Fg(270) + '</div>', Fg(270, True), [Fg(0), Fg(90), Fg(180), Fg(270)], 7,
      'Putaran tidak pernah menghasilkan bayangan cermin. Gambar keempat (F dengan lingkaran merah di sisi berlawanan) adalah bayangan cermin, jadi berbeda.', 'T3', 'sulit', 75),
 item('<b>Gambar yang berbeda.</b> Satu bentuk tidak sepola dengan yang lain.<div>' + circ()+sq()+tri()+penta(NONE)+hexa() + '</div>', penta(NONE), [circ(), sq(), tri(), hexa()], 8,
      'Empat bentuk berwarna (terisi); pentagon satu-satunya yang kosong (tanpa warna).', 'T3', 'mudah', 45),
 item('<b>Analogi gambar.</b> Lingkaran terisi : lingkaran kosong :: persegi terisi : ?<div>' + circ()+circ(NONE)+S('<text x="30" y="38" text-anchor="middle" font-size="26" font-weight="700" fill="#8A7B63">::</text>')+sq()+S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>') + '</div>', sq(NONE), [sq(), circ(NONE), tri(NONE), dia(NONE)], 9,
      'Aturannya: warna dihapus (terisi → kosong) dan bentuk tetap. Persegi terisi menjadi persegi kosong.', 'T4', 'mudah', 45),
 item('<b>Analogi gambar.</b> Segitiga kecil : segitiga besar :: persegi kecil : ?<div>' + tri(0,FILL,0.6)+tri(0,FILL,1.15)+S('<text x="30" y="38" text-anchor="middle" font-size="26" font-weight="700" fill="#8A7B63">::</text>')+sq(FILL,9)+S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>') + '</div>', sq(FILL,23), [sq(FILL,9), sq(NONE,23), tri(0,FILL,1.15), circ(FILL,23)], 10,
      'Aturannya: ukuran diperbesar, bentuk dan warna tetap. Persegi kecil menjadi persegi besar terisi.', 'T4', 'mudah', 45),
 item('<b>Analogi gambar.</b> F tegak : F diputar 90° :: segitiga menunjuk atas : ?<div>' + Fg(0)+Fg(90)+S('<text x="30" y="38" text-anchor="middle" font-size="26" font-weight="700" fill="#8A7B63">::</text>')+tri(0)+S('<text x="30" y="40" text-anchor="middle" font-size="34" font-weight="700" fill="#E8830C">?</text>') + '</div>', tri(90), [tri(0), tri(180), tri(270), sq()], 11,
      'Aturannya: putar 90° searah jarum jam. Segitiga yang menunjuk atas menjadi menunjuk kanan.', 'T4', 'sedang', 60),
 item('<b>Bayangan cermin.</b> Gambar ini dicerminkan kiri–kanan. Hasilnya?<div>' + Fg(0) + S('<text x="30" y="38" text-anchor="middle" font-size="26" font-weight="700" fill="#8A7B63">→</text>') + '</div>', Fg(0, True), [Fg(0), Fg(180), Fg(90), Fg(180, True)], 12,
      'Cermin kiri–kanan menukar sisi kiri dan kanan, tetapi atas dan bawah tidak berubah. Lengan F yang tadinya di kanan pindah ke kiri; lingkaran merah ikut pindah ke sisi kanan.', 'T5', 'sedang', 60),
]

REAL = [
 Qi('L6',0,'Which figure is the odd one out','Gambar di bagian atas soal berisi lima kotak A–E. Kunci mengikuti file sumber.','T3','sulit',90,'Kunci mengikuti file sumber; kami belum memverifikasi pola gambar ini sendiri.'),
 Qi('L6',1,'Which figure will complete the series','Deret titik dan tanda silang; kunci mengikuti file sumber.','T1','sulit',90,'Kunci mengikuti file sumber; kami belum memverifikasi pola gambar ini sendiri.'),
 Qi('L6',2,'Which figure will complete the grid','Matriks 3 × 3 garis diagonal; kunci mengikuti file sumber.','T2','sulit',90,'Kunci mengikuti file sumber; kami belum memverifikasi pola gambar ini sendiri.'),
 Qi('L6',13,'Find which figure completes the second pair','Pasangan pertama: dua lingkaran terpisah menjadi saling menimpa. Pasangan kedua dua bentuk yang berbeda menjadi saling menimpa: gambar A.','T4','sedang',75),
]

CH = dict(
 id='L6', title='Penalaran Figural', unit='Logika', tagline='deret gambar, matriks, gambar yang berbeda, analogi, dan bayangan cermin',
 widgets=['transform'],
 bank_drop=[],
 note='Bab ini hanya punya 14 soal asli (semuanya UNAIR, satu simulasi), dan 4 di antaranya soal gambar murni. Sepuluh lainnya adalah soal "tiga kata → diagram" yang dibahas di bab N5. Kami menambahkan 12 soal latihan buatan STRIKE yang gambarnya dibuat dengan kode, sehingga kuncinya pasti benar. Empat soal asli diberi catatan bahwa kuncinya mengikuti file sumber dan belum kami cek sendiri.',
 sections=[
  dict(title='Kasus pembuka: putar atau cermin?', nav='Kasus pembuka', blocks=[
    dict(t='zero', label='Bayangkan', h='Soal figural tidak memakai kata sama sekali. Yang diuji adalah satu hal: <b>aturan apa yang berubah dari satu gambar ke gambar berikutnya?</b> Posisi, arah, jumlah, warna, ukuran, atau bentuk.'),
    dict(t='html', h='<div style="text-align:center;margin:8px 0">' + Fg(0) + Fg(90) + Fg(180) + Fg(270, True) + Fg(270) + '</div>'),
    dict(t='tebak', prompt='<b>Empat gambar di atas adalah putaran dari bentuk F yang sama, satu adalah bayangan cermin.</b> Gambar nomor berapa yang berbeda?',
         options=['Gambar 1','Gambar 2','Gambar 4','Gambar 5'], correct=2,
         ok='Tepat. ', bad='Belum tepat; jawabannya <b>gambar 4</b>. ',
         fb='Putaran tidak pernah bisa menghasilkan bayangan cermin. Gambar 4 punya lingkaran merah di sisi berlawanan dibanding tetangganya yang diputar sama.'),
  ]),
  dict(title='Dari nol: enam hal yang bisa berubah', nav='Dari nol', q='Posisi, arah, jumlah, warna, ukuran, bentuk.', blocks=[
    dict(t='zero', h='Setiap soal figural menyembunyikan <b>satu sampai tiga aturan</b>. Cara termudah menemukannya: bandingkan dua gambar berurutan dan tanyakan <b>"apa yang berubah?"</b> satu hal pada satu waktu.'),
    dict(t='table', title='Enam hal yang diperiksa', mask=[1,2], head=['Yang berubah','Contoh aturan','Cara mengenali'], rows=[
      ['Posisi','Bergeser satu kotak searah jarum jam','Titik atau kotak arsir berpindah.'],
      ['Arah','Diputar 90° tiap langkah','Bentuk sama tetapi menghadap lain.'],
      ['Jumlah','Bertambah 1 atau 2 tiap langkah','Hitung bentuk yang sama.'],
      ['Warna / isi','Terisi lalu kosong lalu terisi','Cek bagian dalam bentuk.'],
      ['Ukuran','Membesar atau mengecil','Bandingkan lebar.'],
      ['Bentuk','Berganti sisi (segitiga, segiempat, …)','Hitung sudut atau sisi.']]),
    dict(t='box', k='intuisi', h='Bayangkan membaca film strip. Tiap bingkai berbeda sedikit dari bingkai sebelumnya. Tugasmu menjadi "penonton yang teliti" yang mencatat apa persisnya yang berbeda.'),
    dict(t='box', k='jebak', label='Jebakan', h='<b>Memutar vs mencerminkan.</b> Dua gambar yang tampak mirip bisa berbeda karena salah satunya bayangan cermin. Putaran tidak akan pernah menghasilkan bayangan cermin.'),
  ]),
  dict(title='Alat: putar dan cermin', nav='Alat transform', q='Coba putar dan cerminkan bentuk F.', blocks=[
    dict(t='widget', name='transform'),
    dict(t='box', k='intuisi', h='Putar bentuk empat kali dan ia kembali ke awal. Cerminkan dua kali dan ia kembali ke awal. Tetapi cermin sekali, lalu putar sebanyak apa pun: ia <b>tidak pernah</b> sama dengan bentuk awal.'),
  ]),
  dict(title='Rantai berpikir: lima langkah', nav='Rantai 5 langkah', q='Dari gambar sampai jawaban yang dicek.', blocks=[
    dict(t='stepper', steps=[
      dict(t='Langkah 1 · Jenis soal apa?', h='<p>Deret, matriks, beda sendiri, analogi, atau bayangan cermin. Tiap jenis punya cara baca sendiri.</p>'),
      dict(t='Langkah 2 · Bandingkan dua gambar berurutan', h='<p>Apa yang berubah? Satu per satu: posisi, arah, jumlah, warna, ukuran, bentuk.</p><div class="box k-jebak"><b class="t">Jebakan</b>Menemukan satu aturan lalu berhenti. Banyak soal punya dua aturan yang berjalan bersamaan.</div>'),
      dict(t='Langkah 3 · Uji aturan pada pasangan berikutnya', h='<p>Kalau aturanmu benar, ia berlaku pada semua pasangan, bukan hanya yang pertama.</p>'),
      dict(t='Langkah 4 · Terapkan pada gambar terakhir', h='<p>Lakukan perubahan itu pada gambar terakhir untuk menghasilkan jawaban. Gambar jawabannya di kepalamu, lalu cocokkan dengan pilihan.</p>'),
      dict(t='Langkah 5 · Coret pilihan yang melanggar', h='<p>Pilihan bercermin, jumlah salah, atau warna salah langsung dicoret.</p><div class="box k-ujian"><b class="t">Kotak ujian</b>Kalau dua pilihan tersisa, cari aturan kedua yang tersembunyi (warna, ukuran, atau bayangan cermin).</div>'),
    ]),
  ]),
  dict(title='Jenis soal yang berulang', nav='Jenis soal', q='Lima jenis soal figural.', blocks=[
    dict(t='cards', items=[
      dict(id='T1', name='Deret gambar', when='"Which figure will complete the series?"',
           prompt='<b>Titik: 1, 2, 3, 4, ?</b>',
           ans='<b>5 titik.</b> Jumlah naik 1 tiap langkah.',
           extra='Cek posisi, arah, jumlah, dan warna. Banyak deret memakai dua aturan sekaligus.'),
      dict(id='T2', name='Matriks 3 × 3', when='"Which figure will complete the grid?"',
           prompt='<b>Tiap baris dan kolom berisi lingkaran, persegi, segitiga masing-masing sekali.</b> Baris terakhir: segitiga, lingkaran, ?',
           ans='<b>Persegi.</b> Yang belum ada di baris itu.',
           extra='Baca baris dulu, lalu kolom. Aturan sering berlaku di salah satu arah saja.'),
      dict(id='T3', name='Gambar yang berbeda', when='"Which figure is the odd one out?"',
           prompt='<b>Empat gambar terisi dan satu kosong.</b>',
           ans='<b>Yang kosong.</b> Cari ciri yang dimiliki empat gambar lain.',
           extra='Periksa putaran vs cermin sebelum yakin. Banyak jebakan memakai bayangan cermin.'),
      dict(id='T4', name='Analogi gambar', when='"Find which figure completes the second pair in the same way as the first pair."',
           prompt='<b>Lingkaran terisi : lingkaran kosong :: persegi terisi : ?</b>',
           ans='<b>Persegi kosong.</b> Aturan: warna dihapus.',
           extra='Temukan perubahan di pasangan pertama, lalu terapkan ke pasangan kedua.'),
      dict(id='T5', name='Bayangan cermin', when='"Which is the mirror image?"',
           prompt='<b>F dicerminkan kiri–kanan.</b>',
           ans='<b>F yang sisi kiri–kanannya ditukar; atas dan bawah tetap.</b>',
           extra='Cermin kiri–kanan menukar kiri dan kanan. Cermin atas–bawah menukar atas dan bawah.'),
    ]),
  ]),
  dict(title='Gaya soal tiap kampus', nav='Gaya tiap kampus', q='Format tiap kampus.', blocks=[
    dict(t='campus', items=dict(
      UGM='<b>UGM</b> tidak punya soal figural di bank ini.',
      UI='<b>SIMAK KKI</b> tidak punya soal figural di bank ini.',
      UNAIR='<b>TPA IUP</b> (16 soal di sumber, 14 bisa dilatih): deret gambar, matriks, gambar yang berbeda, analogi gambar, dan "tiga kata → diagram" (dibahas di bab N5). Gambarnya berupa hasil scan.')),
    dict(t='box', k='ujian', label='Strategi waktu', h='45–75 detik per soal. Soal gambar paling hemat bila kamu menemukan aturan dari dua gambar pertama.'),
  ]),
  dict(title='Jebakan, ringkasan, dan kartu', nav='Jebakan dan kartu', blocks=[
    dict(t='box', k='jebak', label='Jebakan 1', h='<b>Berhenti di satu aturan.</b> Cek apakah ada aturan kedua.'),
    dict(t='box', k='jebak', label='Jebakan 2', h='<b>Putaran dan cermin tertukar.</b> Putaran tidak bisa menjadi cermin.'),
    dict(t='box', k='jebak', label='Jebakan 3', h='<b>Menghitung kurang teliti.</b> Hitung jumlah bentuk dua kali.'),
    dict(t='box', k='jebak', label='Jebakan 4', h='<b>Arah jarum jam.</b> "Searah" berarti ke kanan dari atas.'),
    dict(t='box', k='jebak', label='Jebakan 5', h='<b>Mengabaikan warna dalam bentuk.</b> Terisi dan kosong adalah dua nilai berbeda.'),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Ringkasan</h3>'),
    dict(t='list', items=['Enam yang diperiksa: posisi, arah, jumlah, warna, ukuran, bentuk.','Bandingkan dua gambar berurutan, uji aturan di pasangan lain.','Putaran tidak pernah menghasilkan bayangan cermin.','Matriks: baca baris dan kolom.','Analogi: temukan aturan di pasangan pertama.']),
    dict(t='html', h='<h3 style="margin:14px 0 4px">Kartu (ketuk untuk membalik)</h3>'),
    dict(t='flash', items=[
      ['Enam hal yang diperiksa','Posisi, arah, jumlah, warna, ukuran, bentuk.'],
      ['Putar 4 × 90°','Kembali ke awal.'],
      ['Cermin 2 ×','Kembali ke awal.'],
      ['Cermin lalu putar','Tidak pernah sama dengan awal.'],
      ['Matriks 3 × 3','Baca baris dan kolom.'],
      ['Analogi gambar','Aturan di pasangan pertama dipakai di pasangan kedua.']]),
  ]),
 ],
 quiz=ITEMS + REAL,
)
