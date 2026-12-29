import json,glob,collections,sys
cnt=collections.Counter(); files=collections.defaultdict(set)
pat=sys.argv[1:]
def walk(o,f):
    if isinstance(o,dict):
        t=o.get('$type')
        if t: 
            t=t.replace('RPG.GameCore.',''); cnt[t]+=1; files[t].add(f)
        for v in o.values(): walk(v,f)
    elif isinstance(o,list):
        for v in o: walk(v,f)
n=0
for p in pat:
    for f in glob.glob(p,recursive=True):
        if 'layout' in f: continue
        try: walk(json.load(open(f)),f); n+=1
        except Exception as e: print('ERR',f,e)
print(n,'files',len(cnt),'types',sum(cnt.values()))
for t,c in cnt.most_common(): print(c,len(files[t]),t)
