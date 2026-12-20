"""Rakit semua bab dan halaman daftar. Jalankan: python3 build.py   (setelah python3 data.py)"""
import json, os, base64, sys, importlib.util, glob, copy
import kelas
R = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(R, '..')
sys.path.insert(0, os.path.join(R, 'bab'))
import i18n

def img(name):
    return 'data:image/png;base64,' + base64.b64encode(open(os.path.join(R, 'assets', name + '.png'), 'rb').read()).decode()

TB = ['T1','T2','T3','T4','T5','T6']
UNITS = [('Numerik', ['N1','N2','N3','N4','N5','N6','N7']), ('Logika', ['L1','L2','L3','L4','L5','L6']),
         ('Verbal', ['V1','V2','V3']), ('English', ['E1','E2','E3']), ('SJT (UGM)', ['S1']), ('TOEFL', TB)]
ORDER = [b for _, bs in UNITS for b in bs]
stat = json.load(open(os.path.join(R, 'data', 'stat.json')))

def load_ch(b):
    p = os.path.join(R, 'bab', b + '.py')
    if not os.path.exists(p): return None
    spec = importlib.util.spec_from_file_location('ch_' + b, p); m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m.CH

chapters = {b: load_ch(b) for b in ORDER}
UIJ = json.load(open(os.path.join(R, 'terj', 'ui.json'), encoding='utf-8')) if os.path.exists(os.path.join(R, 'terj', 'ui.json')) else {}
def sidecar(b):
    p = os.path.join(R, 'terj', b + '.json')
    return json.load(open(p, encoding='utf-8')) if os.path.exists(p) else {}
def strings(o, acc):
    if isinstance(o, str):
        acc.add(o)
        i = o.find('<svg')
        if i > 0: acc.add(o[:i])
    elif isinstance(o, dict):
        for v in o.values(): strings(v, acc)
    elif isinstance(o, (list, tuple)):
        for v in o: strings(v, acc)
    return acc
def title_of(b):
    return chapters[b]['title'] if (b in chapters and chapters[b]) else kelas.BAB.get(b, b)
ready = [b for b in ORDER if chapters[b]]

eng = open(os.path.join(R, 'engine.html'), encoding='utf-8').read()
for i, b in enumerate(ready):
    ch = chapters[b]
    bank = json.load(open(os.path.join(R, 'data', f'bank_{b}.json'))) if os.path.exists(os.path.join(R, 'data', f'bank_{b}.json')) else dict(q=[], p=[])
    prev = ready[i-1] if i else None; nxt = ready[i+1] if i+1 < len(ready) else None
    nav = dict(prev=dict(id=prev, title=chapters[prev]['title']) if prev else None, next=dict(id=nxt, title=chapters[nxt]['title']) if nxt else None)
    side = sidecar(b); common = sidecar('common')
    wjs = ''
    for w in ch.get('widgets', []):
        wjs += open(os.path.join(R, 'widgets', w + '.js'), encoding='utf-8').read() + '\n'
    ch = copy.deepcopy(ch)
    used = {q.pop('_stem') for q in ch.get('quiz', []) if '_stem' in q}
    drops = [d.lower() for d in ch.get('bank_drop', [])]
    dopt = ch.get('bank_drop_opt', [])
    bank['q'] = [x for x in bank['q'] if x['q'] not in used and not any(d in x['q'].lower() for d in drops)
                 and not any(o.startswith(p) for o in x['o'] for p in dopt)]
    h = eng
    h = h.replace('__TITLE__', f"{b} · {ch['title']}")
    for k, n in [('__IMG_IKON__', 'Ikon Kucing Dokter Ceria'), ('__IMG_WIN__', 'Kucing Dokter Merayakan Kemenangan'), ('__IMG_THINK__', 'Kucing Dokter Berpikir dengan Tanda Tanya')]:
        h = h.replace(k, img(n))
    allstr = strings(ch, set()) | strings(nav, set())
    ENd = {}
    for sx in allstr:
        v = i18n.PAIRS.get(sx) or side.get(sx) or common.get(sx)
        if v: ENd[sx] = v
    h = h.replace('__LANG__', 'id').replace('__EN__', json.dumps(ENd, ensure_ascii=False, separators=(',', ':'))).replace('__UI__', json.dumps(UIJ, ensure_ascii=False, separators=(',', ':')))
    h = h.replace('__CHAPTER__', json.dumps(ch, ensure_ascii=False)).replace('__BANK__', json.dumps(bank, ensure_ascii=False, separators=(',', ':'))).replace('__NAV__', json.dumps(nav, ensure_ascii=False))
    h = h.replace('__WIDGETJS__', wjs)
    # jangan biarkan </script> di data memutus skrip
    open(os.path.join(OUT, 'bab', b + '.html'), 'w', encoding='utf-8').write(h)

meta = []
for _, bs in UNITS:
    for b in bs:
        s = stat.get(b, {})
        meta.append(dict(id=b, tb=(b in TB), title=title_of(b), unit=[u for u, x in UNITS if b in x][0], ready=bool(chapters[b]),
                         n=dict(UGM=s.get('UGM', 0), UI=s.get('UI', 0), UNAIR=s.get('UNAIR', 0)),
                         bank=dict(UGM=s.get('bank_UGM', 0), UI=s.get('bank_UI', 0), UNAIR=s.get('bank_UNAIR', 0)),
                         quiz=len(chapters[b]['quiz']) if chapters[b] else 0))
hub = open(os.path.join(R, 'hub.html'), encoding='utf-8').read()
ENH = {}
_com = sidecar('common')
for m_ in meta:
    v = i18n.PAIRS.get(m_['title']) or _com.get(m_['title'])
    if v: ENH[m_['title']] = v
hub = hub.replace('__EN__', json.dumps(ENH, ensure_ascii=False))
hub = hub.replace('__META__', json.dumps(meta, ensure_ascii=False)).replace('__IMG_IKON__', img('Ikon Kucing Dokter Ceria')).replace('__IMG_NUM__', img('Kucing Cilik Belajar Numerik'))
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(hub)
print('bab jadi:', ready)
