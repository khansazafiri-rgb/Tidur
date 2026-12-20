import json, os, html, re
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
_cache = {}
def bank(b):
    if b not in _cache: _cache[b] = json.load(open(os.path.join(D, f'bank_{b}.json')))
    return _cache[b]
def fmt(s):
    s = html.escape(s).replace('\n', '<br>')
    s = re.sub(r'\s+(Conclusions?:)', r'<br>\1', s)
    s = re.sub(r'(Conclusions?:(?:<br>)?)\s*(1\.)', r'\1 \2', s)
    s = re.sub(r'(?<=[\.\w\?])\s+([2-9]\.)\s+(?=[A-Z"])', r'<br>\1 ', s) if 'Conclusion' in s else s
    return s
def Q(babid, find, e, tag, lvl='sedang', t=60, warn=None, nth=0):
    b = bank(babid)
    m = [q for q in b['q'] if find.lower() in q['q'].lower()]
    assert len(m) > nth, f'tidak ketemu di {babid}: {find}'
    q = m[nth]
    d = dict(u=q['u'], src=q['s'], lvl=lvl, t=t, tag=tag, q=fmt(q['q']), o=[html.escape(o) for o in q['o']], a=q['a'], e=e, warn=warn, _stem=q['q'])
    if q['p'] >= 0: d['pass'] = fmt(b['p'][q['p']])
    if q.get('im'): d['im'] = q['im']
    if q.get('os'): d['os'] = q['os']
    return d

def Qi(babid, idx, starts, e, tag, lvl='sedang', t=60, warn=None):
    """Ambil soal bank menurut nomor urut. Kalau nomor bergeser (bank dibangun ulang), cari yang berawalan sama paling dekat."""
    b = bank(babid)
    qs = b['q']
    if not (idx < len(qs) and qs[idx]['q'].startswith(starts)):
        cand = [i for i, x in enumerate(qs) if x['q'].startswith(starts)]
        assert cand, f'{babid}[{idx}] tidak ada soal berawalan "{starts}"'
        idx = min(cand, key=lambda i: abs(i - idx))
    q = qs[idx]
    d = dict(u=q['u'], src=q['s'], lvl=lvl, t=t, tag=tag, q=fmt(q['q']), o=[html.escape(o) for o in q['o']], a=q['a'], e=e, warn=warn, _stem=q['q'])
    if q['p'] >= 0: d['pass'] = fmt(b['p'][q['p']])
    if q.get('im'): d['im'] = q['im']
    if q.get('os'): d['os'] = q['os']
    return d

def own(q, options, a, e, tag, lvl='sedang', t=60, u='UNAIR', src='Soal latihan buatan STRIKE (gaya soal asli)'):
    """Soal buatan sendiri; kunci diverifikasi dengan kode atau penalaran dan diberi label jelas."""
    return dict(u=u, src=src, lvl=lvl, t=t, tag=tag, q=q, o=options, a=a, e=e, warn=None)
