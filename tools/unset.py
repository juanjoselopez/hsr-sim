import json,re,collections
P=json.load(open('./dist/pack.json'))
S=lambda o:json.dumps(o,ensure_ascii=False)
byf=collections.defaultdict(list)
for n,a in P['ab'].items(): byf[a.get('f')].append((n,a))
allt=S([P['mod'],P['tpl']])
setre=re.compile(r'"(?:DynamicKey|[A-Z]\w*Key|[A-Z]\w*Name|Key|FHLJGDGMMHK|DynamicFloatSet)":\s*"([^"]+)"')
glob_set=set()
WR=re.compile(r'Key$|Name$|^FHLJGDGMMHK$|^DynamicFloatSet$|^NHMCBAJHOLP$|^DPJIJDKJFJL$|^KeyOf')
def sw(o):
    if isinstance(o,dict):
        t=o.get('t','')
        if t and not t.startswith('By') and not t in('ByAnd',) :
            for k,v in o.items():
                if isinstance(v,str) and WR.search(k): glob_set.add(v)
        for v in o.values(): sw(v)
    elif isinstance(o,list):
        for v in o: sw(v)
sw([P['ab'],P['mod'],P['tpl']])
dynk=set()
def w(o):
    if isinstance(o,dict):
        if 'DynamicValues' in o and isinstance(o['DynamicValues'],dict): dynk.update(o['DynamicValues'])
        for v in o.values(): w(v)
    elif isinstance(o,list):
        for v in o: w(v)
w([P['ab'],P['mod'],P['tpl'],P['ch'],P['sv'],P['be']])
ri=set()
def r(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if k=='dyn' and isinstance(v,dict): ri.update(a for a,b in v.items() if isinstance(b,list))
            r(v)
    elif isinstance(o,list):
        for v in o: r(v)
r(P)
C=collections.defaultdict(set)
for f,L in byf.items():
    for n,a in L:
        for k in re.findall(r'«([^»]+)»',S(a)):
            if k not in glob_set and k not in dynk and k not in ri: C[k].add(n)
for n,m in P['mod'].items():
    for k in re.findall(r'«([^»]+)»',S(m)):
        if k not in glob_set and k not in dynk and k not in ri: C[k].add('M>'+n)
for n,m in P['tpl'].items():
    for k in re.findall(r'«([^»]+)»',S(m)):
        if k not in glob_set and k not in dynk and k not in ri: C[k].add('T>'+n)
CON=set(re.findall(r"'([^']+)':\[",open('./src/m0_constantes.js').read()))|{'~-1411713971','~-1000084691','~-1309888788','~1659254037','~1182064154','~-1315627076'}
for k,v in sorted(((a,b) for a,b in C.items() if a not in CON),key=lambda q:-len(q[1])): print(len(v),k,list(v)[:3])
