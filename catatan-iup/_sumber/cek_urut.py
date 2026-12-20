"""Pemeriksa soal urutan/jadwal: coba semua permutasi, saring dengan syarat, lalu tanya pernyataan mana yang pasti benar."""
from itertools import permutations
def models(items, cons, n=None):
    n = n or len(items)
    out = []
    for perm in permutations(range(1, len(items)+1)):
        pos = dict(zip(items, perm))
        if all(c(pos) for c in cons): out.append(pos)
    return out
def always(ms, f): return bool(ms) and all(f(m) for m in ms)
def never(ms, f): return bool(ms) and not any(f(m) for m in ms)
def show(name, ms, tests):
    print(f'{name}: {len(ms)} model;', ' '.join(f'{k}={"PASTI" if always(ms,f) else "MUSTAHIL" if never(ms,f) else "mungkin"}' for k,f in tests.items()))
if __name__ == '__main__':
    # [138] turnamen
    it='ABCDEF'  # A=Aces B=Bolts C=Cyclones D=Dynamos E=Eagles F=Flames
    ms=models(list(it),[lambda p:p['A']==1,lambda p:p['B']>p['A']+1,lambda p:p['C']>=4 and p['C']!=6,
        lambda p:abs(p['D']-p['E'])==1,lambda p:p['F']<min(p['D'],p['E']),lambda p:max(p['D'],p['E'])<p['B']])
    show('138 turnamen',ms,{f'{x}terakhir':(lambda p,x=x:p[x]==6) for x in it})
    # [129] menu: Sushi1 Pasta Salad Steak Curry Taco
    it=['Su','Pa','Sa','St','Cu','Ta']
    ms=models(it,[lambda p:p['Su']==1,lambda p:p['Pa']!=2,lambda p:p['Sa']==5,lambda p:abs(p['St']-p['Cu'])==1,
        lambda p:max(p['St'],p['Cu'])<max(p['Ta'],p['Pa']) and min(p['St'],p['Cu'])>min(p['Ta'],p['Pa'])])
    show('129 menu',ms,{x:(lambda p,x=x:p[x]==6) for x in it})
    # [140] band: tahun relatif. D,Bs sama tahun -> pakai nilai tahun 0..5 (bukan permutasi) 
    from itertools import product
    names=['Dr','Bs','Gt','Ls','Kb','Sx','Tb']
    found=[]
    for ys in product(range(6),repeat=7):
        y=dict(zip(names,ys))
        if y['Dr']==y['Bs']==y['Gt']+1 and all(y['Ls']<y[x] for x in names if x!='Ls') and y['Kb']==y['Gt']-1==y['Sx']-1 and y['Tb']>y['Dr']:
            pass
    # tafsir: keyboardist setahun sebelum guitarist DAN saxophonist (gitaris & sax sama tahun)
    for ys in product(range(6),repeat=7):
        y=dict(zip(names,ys))
        if (y['Dr']==y['Bs'] and y['Dr']==y['Gt']+1 and all(y['Ls']<y[x] for x in names if x!='Ls')
            and y['Gt']==y['Kb']+1 and y['Sx']==y['Kb']+1 and y['Tb']>y['Dr']):
            found.append(y)
    mx=set()
    for y in found:
        m=max(y.values()); mx.add(tuple(sorted(k for k,v in y.items() if v==m)))
    print('140 band: model',len(found),'paling baru:',mx)
    # [68] konferensi
    it=['Am','Bu','Ch','De','Ek']
    ms=models(it,[lambda p:p['Ek']<p['Am']<p['Ch'],lambda p:p['Bu']==5,lambda p:p['De']==p['Am']+1])
    show('68 konferensi',ms,{x+'=T1':(lambda p,x=x:p[x]==1) for x in it})
    # [69] permata (kotak A-E = 1..5)
    it=['Red','Blue','Green','Yellow','Purple']
    ms=models(it,[lambda p:p['Red'] not in (1,3),lambda p:p['Blue']==p['Green']+1,lambda p:p['Yellow']==4,lambda p:p['Green']!=2 and p['Purple']!=2])
    show('69 permata',ms,{x+'=E':(lambda p,x=x:p[x]==5) for x in it})
    # [71] modul
    it=['Fi','Gi','Ha','Iv']
    cons=[lambda p:abs(p['Fi']-p['Iv'])!=1,lambda p:p['Gi'] in (1,4),lambda p:min(p['Fi'],p['Gi'])<p['Ha']<max(p['Fi'],p['Gi'])]
    ms=models(it,cons)
    print('71 modul: model',len(ms),[tuple(sorted(m,key=m.get)) for m in ms])
    # [47-50] baris
    it=list('ABCDEFG')
    ms=models(it,[lambda p:p['F']==p['E']+1,lambda p:p['E']==p['G']+4,lambda p:abs(p['C']-p['B'])==1 and abs(p['C']-p['D'])==1 and p['B']!=p['D'],
        lambda p:p['D']-3 in (1,7)])
    print('47-50 baris: model',len(ms),[''.join(sorted(m,key=m.get)) for m in ms])
    # [282-285] Jogja: Ma Ta Pa Gl Pr Mo
    it=['Ma','TS','Pa','GL','Pr','Mo']
    base=[lambda p:p['Ma']<p['Pa'] and p['Ma']<p['Mo'],lambda p:p['Pa']<p['GL'],lambda p:p['Ma']<p['Pr']<p['TS']]
    ms=models(it,base+[lambda p:p['TS']<p['Pa'],lambda p:p['Pr']<p['Mo']])
    show('282 Jogja',ms,{x+'=terakhir':(lambda p,x=x:p[x]==6) for x in it})
    ms=models(it,base+[lambda p:p['Mo']>p['TS'],lambda p:p['GL']<p['Pr']])
    show('283 Jogja',ms,{'TS=2':lambda p:p['TS']==2,'Pr=6':lambda p:p['Pr']==6,'GL=3':lambda p:p['GL']==3,'Pr=2':lambda p:p['Pr']==2})
    ms=models(it,base)
    show('284/285 Jogja',ms,{'Ma pertama':lambda p:p['Ma']==1,'Ma setelah TS':lambda p:p['Ma']>p['TS']})
