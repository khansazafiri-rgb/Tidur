"""Pasang mode gelap (tema.html) ke mesin halaman dan ke semua halaman yang sudah jadi.

    python3 tema.py

Aman dijalankan berulang: blok lama di antara penanda diganti. Berguna karena folder data/ (bank soal)
tidak ada di repo, jadi build.py tidak selalu bisa dijalankan ulang hanya untuk mengubah tampilan.
"""
import glob
import os
import re

R = os.path.dirname(os.path.abspath(__file__))
A, Z = '<!-- tema -->', '<!-- /tema -->'
block = f"{A}\n{open(os.path.join(R, 'tema.html'), encoding='utf-8').read().strip()}\n{Z}\n"

files = [os.path.join(R, 'engine.html'), os.path.join(R, 'hub.html'), os.path.join(R, '..', 'index.html')]
files += sorted(glob.glob(os.path.join(R, '..', 'bab', '*.html')))
for p in files:
    s = open(p, encoding='utf-8', newline='').read()
    s = re.sub(re.escape(A) + r'.*?' + re.escape(Z) + r'\n?', '', s, count=1, flags=re.S)
    i = s.index('</head>')
    with open(p, 'w', encoding='utf-8', newline='') as f:
        f.write(s[:i] + block + s[i:])
print(len(files), 'halaman diperbarui')
