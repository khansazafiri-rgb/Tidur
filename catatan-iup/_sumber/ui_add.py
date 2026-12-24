"""Tambah entri ke terj/ui.json:  python3 ui_add.py  (baca JSON dari stdin)"""
import json, sys, os
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'terj', 'ui.json')
d = json.load(open(p, encoding='utf-8'))
n = json.load(sys.stdin)
d.update(n)
json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print('ui.json:', len(d), 'entri')
