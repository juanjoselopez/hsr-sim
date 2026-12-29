import json,sys,re
P=json.load(open('./dist/pack.json')); pat=sys.argv[1]; b=int(sys.argv[2]) if len(sys.argv)>2 else 500; a_=int(sys.argv[3]) if len(sys.argv)>3 else 300; mx=int(sys.argv[4]) if len(sys.argv)>4 else 4
def s(o): return json.dumps(o,ensure_ascii=False,separators=(',',':')).replace('"t":','').replace('"','')
n_=0
def go(n,o):
    global n_
    t=s(o)
    for m in re.finditer(pat,t):
        if n_>=mx: return
        n_+=1; print('##',n,'…',t[max(0,m.start()-b):m.end()+a_])
for n,a in P['ab'].items():
    go(n,{k:v for k,v in a.items() if k!='mods'})
    for m,d in a.get('mods',{}).items(): go(n+'>'+m,d)
for n,d in P['mod'].items(): go('G>'+n,d)
for n,d in P['tpl'].items(): go('T>'+n,d)
