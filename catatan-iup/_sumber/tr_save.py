import json,sys,os,re
d=json.load(open('/private/tmp/claude-501/s/568906088617/scratchpad/strings.json'))
b=sys.argv[1]; f=f'terj/{b}.json'
m=json.load(open(f)) if os.path.exists(f) else {}
txt=sys.stdin.read(); n=0
for blk in re.split(r'(?m)^#(\d+)\n',txt)[1:] and zip(*[iter(re.split(r'(?m)^#(\d+)\n',txt)[1:])]*2):
    i=int(blk[0]); t=blk[1].rstrip('\n')
    m[d[b][i]]=t; n+=1
json.dump(m,open(f,'w',encoding='utf-8'),ensure_ascii=False,indent=0)
print(b,'saved',n,'total',len(m),'of',len(d[b]))
