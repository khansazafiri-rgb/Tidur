"""Membangun bank soal per bab dari JSON soal. Jalankan: python3 data.py"""
import json, glob, os, re, collections, csv
import kelas
ROOT = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(ROOT, '..', '..', 'JSON soal')
OUT = os.path.join(ROOT, 'data')
IMGW = re.compile(r'\b(figure|image|picture|diagram|shown|graph|chart|pie|above table)\b', re.I)

def pretty(fn):
    s = os.path.splitext(fn)[0]
    s = re.sub(r'^(UGM|UI|UNAIR|SOAL_STRIKE|FIXED)_', '', s)
    s = re.sub(r'^(UGM|UI|UNAIR|SOAL_STRIKE|FIXED)_', '', s)
    s = re.sub(r'_?\d{6}_\d{6}.*$', '', s)
    s = re.sub(r'_Copy$|_1$', '', s)
    return s.replace('_', ' ').strip()

def norm(s): return re.sub(r'\W+', '', s.lower())

def load():
    rows = []
    for f in sorted(glob.glob(os.path.join(SRC, '**/*.json'), recursive=True)):
        fn = os.path.basename(f)
        if fn.startswith('._'): continue
        j = json.load(open(f))
        top = os.path.relpath(f, SRC).split(os.sep)[0]
        univ = 'UGM' if top.startswith('UGM') else 'UI' if top.startswith('UI') else 'UNAIR'
        ctxs = j.get('contexts') or {}
        if isinstance(ctxs, list): ctxs = {c.get('id'): c for c in ctxs}
        pas = {p['id']: p for p in (j.get('passages') or [])}
        for q in j['questions']:
            stem = q.get('question') or q.get('stem') or ''
            cid = q.get('context_id') or q.get('passage_id')
            ct = ''
            if cid in ctxs: ct = ctxs[cid].get('text') or ''
            elif cid in pas: ct = pas[cid].get('text') or ''
            opts = q.get('options')
            if isinstance(opts, dict): ol = [(k, v) for k, v in opts.items()]
            else: ol = [(o.get('key'), o.get('text')) for o in (opts or [])]
            osvg = [(o.get('svg') if isinstance(o, dict) else None) for o in (opts or [])] if isinstance(opts, list) else []
            if not any(osvg) or not all(str((o.get('text') if isinstance(o, dict) else '') or '').startswith('Diagram') for o in (opts or [])): osvg = []
            ims = []
            for fk in ('image_data_uri', 'diagram_image_data_uri', 'figure_data_uri', 'diagram_svg_data_uri'):
                v = q.get(fk)
                if isinstance(v, str) and v.startswith('data:'): ims.append(v)
            v = q.get('image_svg')
            if isinstance(v, str) and '<svg' in v: ims.append(v)
            cimg = ctxs.get(cid) if cid in ctxs else (pas.get(cid) if cid in pas else None)
            cims = []
            if isinstance(cimg, dict):
                v = cimg.get('image_data_uri')
                if isinstance(v, str) and v.startswith('data:'): cims.append(v)
            rows.append(dict(univ=univ, folder=top, file=fn, src=pretty(fn), section=q.get('section'), unit=q.get('unit'),
                sub=q.get('subtopic'), stem=stem, ctxtext=ct, ol=ol, ans=q.get('correct_answer') or q.get('answer'),
                expl=q.get('explanation'), hasimg=bool(q.get('image_data_uri')), typ=q.get('type'), ctx=cid, ims=ims, cims=cims, osvg=osvg,
                opts=[f"{k}. {v}" for k, v in ol]))
    return rows

def dedupe(rows):
    best = {}
    for r in rows:
        key = norm(r['stem'] + '|'.join(v or '' for _, v in r['ol']))[:300]
        sc = (1 if r['ans'] else 0) * 2 + (1 if r['expl'] else 0)
        if key not in best or sc > best[key][0]: best[key] = (sc, r)
    return [v[1] for v in best.values()]

def usable(r):
    if not r['ans'] or isinstance(r['ans'], list): return False
    a = str(r['ans']).strip().upper()
    t = (r['stem'] or '') + ' '.join(v or '' for _, v in r['ol'])
    if 'original printed question' in t.lower(): return False
    if r['hasimg'] and IMGW.search(t) and not (r['ims'] or r['cims']): return False
    if len(r['ol']) < 2: return False
    if a not in [str(k).upper() for k, _ in r['ol']]: return False
    return True

def main():
    rows = load()
    uniq = dedupe(rows)
    stat = collections.defaultdict(collections.Counter)
    bank = collections.defaultdict(lambda: dict(q=[], p=[]))
    pidx = collections.defaultdict(dict)
    for r in uniq:
        b, how = kelas.classify(r); r['bab'] = b or '??'
        st = stat[r['bab']]; st[r['univ']] += 1
        if not r['ans']: st['nokey'] += 1
        if not usable(r):
            if r['ans'] and not isinstance(r['ans'], list): st['excl'] += 1
            continue
        st['bank'] += 1; st['bank_' + r['univ']] += 1
        a = str(r['ans']).strip().upper()
        letters = [str(k).upper() for k, _ in r['ol']]
        p = -1
        if r['ctxtext']:
            ck = norm(r['ctxtext'])[:200]
            if ck not in pidx[r['bab']]:
                pidx[r['bab']][ck] = len(bank[r['bab']]['p']); bank[r['bab']]['p'].append(r['ctxtext'])
            p = pidx[r['bab']][ck]
        e = r['expl'] if isinstance(r['expl'], str) else ''
        item = dict(u=r['univ'], s=r['src'], q=r['stem'], o=[v for _, v in r['ol']], a=letters.index(a), e=e, p=p)
        if r['ims'] or r['cims']: item['im'] = (r['cims'] + r['ims'])
        if r['osvg']: item['os'] = [x or '' for x in r['osvg']]
        bank[r['bab']]['q'].append(item)
    os.makedirs(OUT, exist_ok=True)
    for b, d in bank.items():
        json.dump(d, open(os.path.join(OUT, f'bank_{b}.json'), 'w'), ensure_ascii=False)
    json.dump({b: dict(v) for b, v in stat.items()}, open(os.path.join(OUT, 'stat.json'), 'w'), ensure_ascii=False, indent=1)
    with open(os.path.join(ROOT, '..', '03_Peta_Soal_ke_Bab.csv'), 'w', newline='', encoding='utf-8-sig') as f:
        w = csv.writer(f); w.writerow(['kampus', 'folder', 'file', 'kode_bab', 'nama_bab', 'punya_kunci', 'masuk_bank_latihan', 'kutipan_soal'])
        for r in uniq:
            w.writerow([r['univ'], r['folder'], r['file'], r['bab'], kelas.BAB.get(r['bab'], ''), 'ya' if r['ans'] else 'tidak', 'ya' if usable(r) else 'tidak', re.sub(r'\s+', ' ', r['stem'] or '')[:90]])
    tot = collections.Counter()
    print(f"{'bab':4s} {'UGM':>4s} {'UI':>4s} {'UNAIR':>5s} | bank {'UGM':>4s} {'UI':>4s} {'UNAIR':>5s} | tanpa kunci")
    for b in list(kelas.BAB) + ['??']:
        s = stat[b]
        print(f"{b:4s} {s['UGM']:4d} {s['UI']:4d} {s['UNAIR']:5d} |      {s['bank_UGM']:4d} {s['bank_UI']:4d} {s['bank_UNAIR']:5d} | {s['nokey']}")
        for k in s: tot[k] += s[k]
    print('total unik', len(uniq), 'bank', tot['bank'])

if __name__ == '__main__':
    main()
