import json,re,sys
P=json.load(open('./dist/pack.json')); s=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('"t":','').replace('"','')
L=[l.split(' ',2) for l in open('/tmp/unset.txt')]; a,b=int(sys.argv[1]),int(sys.argv[2])
skip={'~1659254037','~1182064154','~-1315627076','StanceUnit'}
R=[]
for n,k,w in L:
    if k in skip or 'MLevel_' in w or 'Challenge_Month' in w or 'Monster_Rogue' in w or 'InLevel' in w and ',' not in w or 'RougeLevel' in w or 'MAssistant' in w: continue
    R.append(k)
for k in R[a:b]:
    c=0
    for sec in('ab','mod','tpl'):
        for n,o in P[sec].items():
            t=s(o)
            for m in re.finditer(re.escape('«'+k+'»'),t):
                if c>=1: break
                c+=1; print('##',k,'|',n,'|',t[max(0,m.start()-260):m.end()+130])
