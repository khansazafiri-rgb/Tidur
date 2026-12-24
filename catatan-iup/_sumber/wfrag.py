import re,glob,json,sys
SKIP={'bukti.js','dengar.js','klausa.js','skor.js'}
STOP=set("yang dan dari ke di untuk kamu ini itu tidak atau hasil nilai pilih klik cek ulang salah benar mulai langkah cari jawab tebak mode data jumlah rata selisih semua ada kalau jika maka harus bisa belum tepat sama dengan pada satu dua tiga angka urutan posisi kata huruf sudut jarum akar faktor awal akhir naik turun ukuran besaran berubah alasan panjang lihat himpunan premis kesimpulan pasti tengah terurut isi minimal pisahkan koma spasi tulis rumus sampai lebih kecil titik uji tetap kamu sebab akibat".split())
frags={}
for f in sorted(glob.glob('widgets/*.js')):
    n=f.split('/')[-1]
    if n in SKIP:continue
    s=open(f).read()
    for m in re.finditer(r"'((?:[^'\\\n]|\\.)*)'|\"((?:[^\"\\\n]|\\.)*)\"|`((?:[^`\\]|\\.)*)`",s,re.S):
        x=next(g for g in m.groups() if g is not None)
        x=re.sub(r"\$\{[^{}]*(\{[^{}]*\}[^{}]*)*\}","\x00",x)   # drop expressions
        x=re.sub(r"<[^>]*>","\x00",x)
        for p in x.split("\x00"):
            p=p.replace('&gt;','>').replace('&lt;','<').replace('&amp;','&')
            q=p.strip()
            if len(q)<3 or not re.search(r"[A-Za-z]{3}",q):continue
            words=set(re.findall(r"[a-z]+",q.lower()))
            if words&STOP or re.search(r"[A-Z][a-z]{3,}",q) and ' ' in q:
                frags.setdefault(p,set()).add(n)
json.dump({k:sorted(v) for k,v in frags.items()},open('/private/tmp/claude-501/s/568906088617/scratchpad/wfrag.json','w'),ensure_ascii=False,indent=0)
for k,v in sorted(frags.items(),key=lambda kv:(sorted(kv[1])[0],kv[0])):print(sorted(v)[0][:-3].ljust(9),repr(k)[:140])
print(len(frags))
