"""Pemeriksa silogisme: enumerasi semua model. Bentuk: all, none, some, somenot."""
import itertools
def models(terms, prem, imp):
    n=len(terms); R=1<<n
    out=[]
    for mask in range(1<<R):
        reg=[r for r in range(R) if mask>>r&1]
        if imp and not all(any(r>>i&1 for r in reg) for i in range(n)): continue
        if all(ev(f,terms,reg) for f in prem): out.append(reg)
    return out
def ev(f,terms,reg):
    k,x,y=f; i,j=terms.index(x),terms.index(y)
    if k=='all': return not any((r>>i&1) and not (r>>j&1) for r in reg)
    if k=='none': return not any((r>>i&1) and (r>>j&1) for r in reg)
    if k=='some': return any((r>>i&1) and (r>>j&1) for r in reg)
    if k=='somenot': return any((r>>i&1) and not (r>>j&1) for r in reg)
def verdict(terms,prem,concl,imp):
    M=models(terms,prem,imp)
    if not M: return 'KONTRADIKSI'
    v=[ev(concl,terms,m) for m in M]
    return 'pasti' if all(v) else ('salah' if not any(v) else 'mungkin')
def follows(terms,prem,concls,imp):
    return [i+1 for i,c in enumerate(concls) if verdict(terms,prem,c,imp)=='pasti']
if __name__=='__main__':
    T=lambda *a:list(a)
    tests=[
     ('71 pencils/pens/inks',T('pencil','pen','ink'),[('all','pencil','pen'),('all','pen','ink')],[('all','pencil','ink'),('some','ink','pencil')],[1,2]),
     ('72',T('paper','pen','pencil'),[('some','paper','pen'),('all','pencil','pen')],[('some','pen','pencil'),('some','pen','paper')],[1,2]),
     ('70',T('poet','goat','tree'),[('all','poet','goat'),('some','goat','tree')],[('some','poet','tree'),('some','tree','goat')],[2]),
     ('73',T('car','cat','fan'),[('all','car','cat'),('all','fan','cat')],[('all','car','fan'),('some','fan','car')],[]),
     ('66',T('book','pencil','eraser'),[('all','book','pencil'),('none','pencil','eraser')],[('all','pencil','book'),('some','eraser','book'),('none','book','eraser'),('some','book','eraser')],[3]),
     ('67',T('key','stapler','sticker','pen'),[('some','key','stapler'),('some','stapler','sticker'),('all','sticker','pen')],[('some','pen','stapler'),('some','sticker','key'),('none','sticker','key'),('some','stapler','key')],[1,4]),
     ('74',T('paper','book','bag','purse'),[('all','paper','book'),('all','bag','book'),('some','purse','bag')],[('some','paper','bag'),('some','book','paper'),('some','book','purse')],[2,3]),
     ('65',T('car','scooter','cycle'),[('some','car','scooter'),('none','scooter','cycle')],[('none','car','cycle'),('none','scooter','car'),('some','car','cycle'),('some','scooter','car')],[4]),
     ('58',T('poet','poem','song'),[('some','poet','poem'),('none','poem','song')],[('somenot','poem','song'),('some','song','poem')],[1]),
     ('61',T('lock','key','bat','watch'),[('all','lock','key'),('all','key','bat'),('some','watch','bat')],[('some','bat','lock'),('some','watch','key'),('all','key','lock')],[1]),
     ('62',T('book','paper','journal','calendar'),[('all','book','paper'),('some','paper','journal'),('some','journal','calendar')],[('some','journal','book'),('some','calendar','paper'),('some','book','journal'),('some','book','calendar')],[]),
     ('69',T('envelope','gum','seal','adhesive'),[('some','envelope','gum'),('some','gum','seal'),('some','seal','adhesive')],[('some','envelope','seal'),('some','gum','adhesive'),('some','adhesive','seal'),('some','adhesive','gum')],[3]),
     ('68',T('ant','parrot','apple'),[('some','ant','parrot'),('all','parrot','apple')],[('all','apple','parrot'),('some','ant','apple')],[2]),
     ('64',T('cup','book','shirt'),[('all','cup','book'),('all','book','shirt')],[('somenot','cup','shirt'),('some','shirt','cup')],[2]),
     ('UI19',T('door','dog','cat'),[('none','door','dog'),('all','dog','cat')],[('none','door','cat'),('none','cat','door'),('some','cat','dog'),('all','cat','dog')],[3]),
     ('UI20',T('green','blue','white'),[('all','green','blue'),('all','blue','white')],[('some','blue','green'),('some','white','green'),('somenot','green','white'),('all','white','blue')],[1,2]),
     ('UI21',T('question','answer','writer','poet'),[('some','question','answer'),('some','answer','writer'),('all','writer','poet')],[('some','writer','answer'),('some','poet','question'),('all','question','poet'),('some','poet','answer')],[1,4]),
     ('UI17',T('mango','yellow','tixo','green'),[('some','mango','yellow'),('some','tixo','mango')],[('some','mango','green'),('some','tixo','yellow')],[]),
     ('UI18',T('paper','pen','pencil'),[('some','paper','pen'),('all','pencil','pen')],[('some','pen','pencil'),('some','pen','paper')],[1,2]),
    ]
    bad=0
    for name,terms,prem,concls,expect in tests:
        a=follows(terms,prem,concls,True)
        b=follows(terms,prem,concls,False)
        ok='OK ' if a==expect else 'XX '
        if a!=expect: bad+=1
        print(ok,name,'impor ON:',a,'| impor OFF:',b,'| kunci:',expect)
    print('beda dari kunci:',bad)
