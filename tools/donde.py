"""¿En qué habilidad o estado aparece un tipo de instrucción (y campo)?  python3 tools/donde.py Tipo[.Campo] ..."""
import json,sys
p=json.load(open('dist/pack.json')); e=json.load(open('dist/en.json'))
Q=[a.split('.') for a in sys.argv[1:]]; R={tuple(q):[] for q in Q}
def w(o,path):
    if isinstance(o,dict):
        for q in Q:
            if o.get('t')==q[0] and (len(q)<2 or q[1] in o): R[tuple(q)].append(('>'.join(path[-4:]),json.dumps(o,ensure_ascii=False)[:260]))
        for k,v in o.items(): w(v,path+[k] if k not in('SuccessTaskList','FailedTaskList','TaskList') else path)
    elif isinstance(o,list): [w(x,path) for x in o]
for k in ('ab','mod','tpl'): w(p[k],[k])
w({k:v for k,v in e.items() if k!='en'},['en'])
for q,L in R.items():
    print('\n#','.'.join(q),len(L)); s=set()
    for a,b in L:
        if a in s: continue
        s.add(a); print('  ',a,'\n       ',b)
        if len(s)>7: break
