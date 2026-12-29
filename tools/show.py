import json,sys
P=json.load(open('./dist/pack.json')); pat=sys.argv[1]; n=int(sys.argv[2]) if len(sys.argv)>2 else 3000
def s(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('"t":','').replace('"','')
seen=0
for k,a in P['ab'].items():
    if k==pat: print('AB',k,s({q:v for q,v in a.items() if q!='mods'})[:n]); seen=1; print('   mods:',list(a.get('mods',{})))
    for m,d in (a.get('mods') or {}).items():
        if m==pat: print('MOD',m,'en',k,s(d)[:n]); seen=1
if pat in P['mod']: print('GMOD',pat,s(P['mod'][pat])[:n]); seen=1
if pat in P['tpl']: print('TPL',pat,s(P['tpl'][pat])[:n]); seen=1
for a in P['ab'].values():
    if pat in (a.get('tpl') or {}): print('ATPL',s(a['tpl'][pat])[:n]); seen=1; break
if pat in P['alias']: print('ALIAS',s(P['alias'][pat])[:n]); seen=1
if not seen: print('similar:',[k for k in list(P['ab'])+list(P['mod'])+[m for a in P['ab'].values() for m in a.get('mods',{})] if pat.lower() in k.lower()][:60])
