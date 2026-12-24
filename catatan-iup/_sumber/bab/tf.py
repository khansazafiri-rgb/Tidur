"""Pembantu penulisan bab TOEFL/ELPT dwibahasa."""
from i18n import L
from pick import own

SRC = L('Latihan buatan STRIKE (gaya TOEFL/ELPT)', 'STRIKE practice (TOEFL/ELPT style)')

def sk(n, name, h, ex=None, tip=None, chk=None):
    """Satu skill. name/h/tip/chk sudah dibungkus L(...). ex = [(tanda, kalimat, catatan_atau_None)]."""
    return dict(t='skill', id=f'K{n}', n=n, name=name, h=h, ex=ex or [], tip=tip, chk=chk)

def X(mark, sent, note=None):
    return [mark, sent, note]

def Q(stem, opts, a, ei, ee, tag, lvl='sedang', t=45):
    return own(stem, opts, a, L(ei, ee), tag, lvl, t, u='ALL', src=SRC)

def Z(label_i, label_e, h_i, h_e):
    return dict(t='zero', label=L(label_i, label_e), h=L(h_i, h_e))

def H(i, e):
    return dict(t='html', h=L(i, e))

def BX(k, i, e, label=None):
    d = dict(t='box', k=k, h=L(i, e))
    if label: d['label'] = L(*label)
    return d

def RV(qi, qe, ai, ae, label=None):
    d = dict(t='reveal', q=L(qi, qe), a=L(ai, ae))
    if label: d['label'] = L(*label)
    return d

def TB(prompt, opts, correct, fbi, fbe, title=None):
    d = dict(t='tebak', prompt=prompt, options=opts, correct=correct, fb=L(fbi, fbe))
    if title: d['title'] = L(*title)
    return d

def CAMPUS(ui_i, ui_e, unair_i, unair_e):
    return dict(t='campus', items={'UI': L(ui_i, ui_e), 'UNAIR': L(unair_i, unair_e)})
