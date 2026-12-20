"""Menyiapkan data/sjt.json (74 soal SJT unik dari UGM SJT Prep)."""
import json, re, os
raw = json.load(open('/private/tmp/claude-501/s/568906088617/scratchpad/s1_raw.json'))
seen = {}; out = []
def clean(s):
    s = re.sub(r'\s*Rank in order the appropriateness of the following actions in response to this situation \(1= Most appropriate; 5= Least appropriate\)\.?', '', s)
    s = re.sub(r'\s*Rank in order the importance of the following[^.]*\.?\s*\(1= Most[^)]*\)\.?', '', s)
    s = re.sub(r'\s*Choose the THREE most appropriate actions to take in this situation\.?', '', s)
    return s.strip()
for r in raw:
    sig = (r['typ'], ''.join(r['ans']), r['opts'][0][:25].lower())
    if sig in seen: continue
    seen[sig] = 1
    out.append(dict(t='r' if r['typ'] == 'sjt_ranking' else 's', stem=clean(r['stem']), keys=r['keys'], opts=r['opts'], ans=r['ans'], e=r['expl'] or '',
                    imp=('importance' in r['stem'].lower() and 'Rank in order the importance' in r['stem'])))
json.dump(out, open('data/sjt.json', 'w'), ensure_ascii=False)
print(len(out), sum(1 for x in out if x['t'] == 'r'), sum(1 for x in out if x['t'] == 's'), sum(1 for x in out if x['imp']), os.path.getsize('data/sjt.json'))
for x in out[:3]: print(x['stem'][-120:])
