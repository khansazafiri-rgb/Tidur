import sys,os,re,json,importlib.util
R=os.getcwd(); sys.path.insert(0,R); sys.path.insert(0,os.path.join(R,'bab')); os.chdir('bab')
SKIP={'k','id','lvl','_stem','unit','src','ei','type','mask','kind'}
BT={'html','zero','box','list','seq','reveal','tebak','stepper','cards','table','flash','campus','widget','skill'}
STOP=set('yang dan di ke dari untuk dengan adalah tidak ini itu atau pada jika maka kita bisa akan sudah lebih dalam saja kalau karena sebagai oleh satu dua semua setiap apa cara soal jawaban pilih hitung angka bilangan nilai berapa kamu tanpa dulu lalu hanya masih belum sama beda'.split())
DICT=set(w.strip().lower() for w in open('/usr/share/dict/words',encoding='latin-1'))|set(w.strip().lower() for w in open('/usr/share/dict/propernames'))
def eng_known(x):
    return x in DICT or x.rstrip('s') in DICT or x.rstrip('es') in DICT or x.rstrip('ed') in DICT or x.rstrip('ing') in DICT
def indo2(s):
    t=re.sub(r'<[^>]+>',' ',s); w=[x for x in re.findall(r"[A-Za-z]{3,}",t.lower())]
    if not w: return False
    unk=[x for x in w if not eng_known(x)]
    return len(unk)>=1 and len(unk)/len(w)>=0.25
def indo(s):
    if len(s)<4: return False
    t=re.sub(r'<[^>]+>',' ',s); w=re.findall(r"[A-Za-z]+",t.lower())
    if not w: return False
    ENG=set('the and of to is are you your in on for with that this it be as at by an was were from have has not or'.split())
    a=sum(1 for x in w if x in STOP); e=sum(1 for x in w if x in ENG)
    return a>=1 and a>e
def walk(o,out,key=None):
    if isinstance(o,str):
        if key in SKIP or (key=='t' and o in BT) or o.startswith('data:') or o.lstrip().startswith('<svg'): return
        i=o.find('<svg')
        if i>0: o=o[:i]
        if indo(o) or indo2(o): out.append(o)
    elif isinstance(o,list):
        for x in o: walk(x,out,key)
    elif isinstance(o,dict):
        for k,v in o.items(): walk(v,out,k)
OLD=['N1','N2','N3','N4','N5','N6','N7','L1','L2','L3','L4','L5','L6','V1','V2','V3','E1','E2','E3','S1']
res={}
old=json.load(open('/private/tmp/claude-501/s/568906088617/scratchpad/strings.json'))
for b in OLD:
    sp=importlib.util.spec_from_file_location('m'+b,b+'.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
    out=[]; walk(m.CH,out)
    seen=[]; 
    for s in out:
        if s not in seen: seen.append(s)
    seen=[x for x in old.get(b,[])]+[x for x in seen if x not in old.get(b,[])]
    res[b]=seen
json.dump(res,open('/private/tmp/claude-501/s/568906088617/scratchpad/strings.json','w'),ensure_ascii=False)
tot=0
for b,v in res.items():
    c=sum(len(s) for s in v); tot+=c; print(b,len(v),c)
print('TOTAL',tot)
