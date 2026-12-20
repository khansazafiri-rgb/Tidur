import json,sys
d=json.load(open('/private/tmp/claude-501/s/568906088617/scratchpad/strings.json'))
b=sys.argv[1]; a=int(sys.argv[2]) if len(sys.argv)>2 else 0; z=int(sys.argv[3]) if len(sys.argv)>3 else 10**6
done=json.load(open(f'terj/{b}.json')) if __import__('os').path.exists(f'terj/{b}.json') else {}
com=json.load(open('terj/common.json'))
for i,s in enumerate(d[b]):
    if a<=i<z and s not in done and s not in com: print(f'#{i}\n{s}')
