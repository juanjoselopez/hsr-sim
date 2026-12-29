# qué hacen los guiones con @ParamEntity/@ParamEntity2 en un evento: python3 tools/cbuse.py OnAfterSkillUse
import json,sys,re
P=json.load(open('./dist/pack.json')); ev=sys.argv[1]; pat=sys.argv[2] if len(sys.argv)>2 else 'ParamEntity'; n=int(sys.argv[3]) if len(sys.argv)>3 else 160
def c(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('"t":','').replace('"','')
seen=set()
def go(w,m,d):
    q=(d.get('cb') or {}).get(ev)
    if not q: return
    s=c(q)
    for x in list(re.finditer(pat,s))[:2]:
        t=s[max(0,x.start()-n):x.end()+n]
        if t in seen: continue
        seen.add(t); print('##',m,'…',t)
for a,o in P['ab'].items():
    for m,d in (o.get('mods') or {}).items(): go(a,m,d)
for m,d in P['mod'].items(): go('G',m,d)
