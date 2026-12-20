import sys,os,json,importlib.util
R=os.getcwd(); sys.path.insert(0,R); sys.path.insert(0,os.path.join(R,'bab')); os.chdir('bab')
def strs(o,out):
    if isinstance(o,str): out.add(o)
    elif isinstance(o,list) or isinstance(o,tuple):
        for x in o: strs(x,out)
    elif isinstance(o,dict):
        for v in o.values(): strs(v,out)
FIX={
'N5':{'Dua bersarang dan satu terpisah':'Two nested and one separate','A bagian dari B, C asing':'A is part of B, C is unrelated','Satu lingkaran besar memuat dua yang terpisah':'One big circle containing two separate ones','kategori dan dua jenisnya':'a category and its two kinds','Tiga lingkaran bersarang':'Three nested circles','A di dalam B di dalam C':'A inside B inside C'},
'E1':{'NOT dan EXCEPT':'NOT and EXCEPT'},
'E2':{'Bagian mana yang mengandung kesalahan?':'Which part contains the error?','Penanda "ago" memakai':'The marker "ago" uses','Past simple (was opened), bukan present.':'Simple past (was opened), not present.'},
'T1':{'Menurut tabel konversi ELPT, berapa jumlah soal maksimum pada bagian':'According to the ELPT conversion table, what is the maximum number of questions in the'},
'L1':{'Mana yang pasti benar?':'Which one is certainly true?','Mana yang pasti?':'Which one is certain?','bertentangan dengan pernyataan yang mana?':'contradicts which statement?'},
}
for ch,m in FIX.items():
    sp=importlib.util.spec_from_file_location('m'+ch,ch+'.py'); mod=importlib.util.module_from_spec(sp); sp.loader.exec_module(mod)
    S=set(); strs(mod.CH,S)
    p=f'../terj/{ch}.json'; d=json.load(open(p)) if os.path.exists(p) else {}
    n=0
    for s in S:
        e=s
        for k,v in m.items(): e=e.replace(k,v)
        if e!=s: d[s]=e; n+=1
    json.dump(d,open(p,'w'),ensure_ascii=False,indent=0); print(ch,n)
