# imprime una habilidad o estado del guion en forma compacta: python3 tools/ab.py NOMBRE [máx] [regex contexto]
import json,re,sys
P=json.load(open('./dist/pack.json')); n=sys.argv[1]; mx=int(sys.argv[2]) if len(sys.argv)>2 else 3000; rx=sys.argv[3] if len(sys.argv)>3 else None
def c(o): return re.sub(r'"(\w+)":',r'\1:',json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('"t":','')).replace('"','')
def out(k,o):
    s=c(o)
    if rx:
        for m in list(re.finditer(rx,s))[:4]: print('##',k,'…',s[max(0,m.start()-mx//2):m.end()+mx//2])
    else: print('##',k,s[:mx])
for k,a in P['ab'].items():
    if k==n: out(k,a)
    for m,d in (a.get('mods') or {}).items():
        if m==n: out(k+'>'+m,d)
if n in P['mod']: out('G '+n,P['mod'][n])
if n in P['alias']: out('alias '+n,P['alias'][n])
if n in P['tpl']: out('tpl '+n,P['tpl'][n])
