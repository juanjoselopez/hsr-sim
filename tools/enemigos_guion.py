"""Compila los guiones de los enemigos de las salas (y de lo que invocan) → dist/en.json.
Uso: python3 tools/enemigos_guion.py        (después de build_pack.py; armar.py lo mete en el paquete)
Reutiliza el compilador de build_pack: mismo formato que los guiones de personajes."""
import sys,os,json,glob,re,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import build_pack as B
from build_pack import *
R0=os.path.dirname(ROOT)
MCF={x['MonsterID']:x for f in('MonsterConfig','MonsterUniqueConfig') for x in L(f)}
MTT={x['MonsterTemplateID']:x for f in('MonsterTemplateConfig','MonsterTemplateUniqueConfig') for x in L(f)}
MSK={x['SkillID']:x for f in('MonsterSkillConfig','MonsterSkillUniqueConfig') for x in L(f)}
import enemigos as EN
EN.Lector.limpia=staticmethod(lambda q: clean(q))
rows=json.load(open(R0+'/tmp/rows.json',encoding='utf8')); ids=[]
for x in rows['sala_enemigos']:
    i=int(x['enemigo_id']); 
    if i not in ids: ids.append(i)
# ---- 1. leer todos los archivos de enemigos y ampliar los nombres de variables
MF=sorted(glob.glob(CFG+'ConfigAbility/Monster/*.json')+glob.glob(CFG+'ConfigAbility/BattleEvent/*.json')+glob.glob(CFG+'ConfigAbility/Level/*.json')+glob.glob(CFG+'ConfigAbility/Activity/Avatar/*AvatarChange_W*.json')); MF=[f for f in MF if 'layout' not in f]
W1={}
for f in MF:
    try: W1[f]=json.load(open(f,encoding='utf8'))
    except Exception: continue
def ws2(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if len(k)<90: B.H.setdefault(h(k),k)
            if isinstance(v,str):
                if len(v)<90: B.H.setdefault(h(v),v)
            else: ws2(v)
    elif isinstance(o,list):
        for v in o:
            if isinstance(v,str): B.H.setdefault(h(v),v)
            else: ws2(v)
for d in W1.values(): ws2(d)
for f in glob.glob(CFG+'ConfigCharacter/Monster/*.json'):
    if 'layout' in f: continue
    for k in (json.load(open(f,encoding='utf8')).get('CustomValues') or {}): B.H.setdefault(h(k),k)
for f in glob.glob(ROOT+'/ExcelOutput/Monster*Config*.json'):
    for x in json.load(open(f,encoding='utf8')):
        for k in (x.get('CustomValueTags') or []) if isinstance(x,dict) else []:
            if isinstance(k,str): B.H.setdefault(h(k),k)   # etiquetas con las que los guiones reconocen a cada enemigo
RA={}; RM={}
for f,d in W1.items():
    for a in d.get('AbilityList') or []: RA.setdefault(a['Name'],a)
    for n,m in (d.get('GlobalModifiers') or {}).items(): RM.setdefault(n,m)
    for n,m in (d.get('ModifierMap') or {}).items(): RM.setdefault(n,m)
TPL={}; ALI={}
for d in W1.values():
    for n,t in (d.get('GlobalTargetAlias') or {}).items(): ALI.setdefault(n,clean(t))
for d in W1.values():
    for t in (d.get('GlobalTemplates') or [])+(d.get('TaskListTemplate') if isinstance(d.get('TaskListTemplate'),list) else []): TPL.setdefault(t['Name'],t)
# ---- 2. alcance desde cada enemigo
OUT={'en':{},'ab':{},'mod':{},'tpl':{},'be':{},'alias':{}}; falta=collections.Counter()
def pon_ab(n):
    if n in OUT['ab'] or n in PK['ab'] or '_Camera' in n: return
    a=RA.get(n)
    if not a: falta['ab '+n]+=1; return
    r={}
    for k in('OnAdd','OnStart','OnInsertAbort'):
        c=clean(a.get(k)) if a.get(k) else None
        if c: r[k]=c
    if (a.get('TargetInfo') or {}).get('TargetType'): r['tt']=a['TargetInfo']['TargetType']
    if a.get('DynamicValues'):
        x=clean({'DynamicValues':a['DynamicValues']})
        if x.get('dyn'): r['dyn']=x['dyn']
    if a.get('Modifiers'): r['mods']={q:mod(m) for q,m in a['Modifiers'].items()}
    if a.get('TaskListTemplate'): r['tpl']={t['Name']:clean(t.get('TaskList',[])) for t in a['TaskListTemplate']}
    OUT['ab'][n]=r; sigue(r)
def pon_mod(n):
    if n in OUT['mod'] or n in PK['mod']: return
    if n in RM: OUT['mod'][n]=mod(RM[n]); sigue(OUT['mod'][n])
def pon_tpl(n):
    if n in OUT['tpl'] or n in PK['tpl'] or n not in TPL: return
    t=TPL[n]; tdy(t); OUT['tpl'][n]=clean(t.get('TaskList',[])) or []; sigue(OUT['tpl'][n])
def sigue(o):
    if isinstance(o,dict):
        for k in('ModifierName','SubModifierName','Modifier'):
            if isinstance(o.get(k),str): pon_mod(o[k])
        for k in('AbilityName','EntryAbility','InsertAbilityName'):
            if isinstance(o.get(k),str): pon_ab(o[k])
        if o.get('t')=='IncludeTaskListTemplate' and isinstance(o.get('Name'),str): pon_tpl(o['Name'])
        if o.get('t') in('SummonMonster','SummonPartner'): summon(o)
        if o.get('t')=='CreateBattleEvent' and isinstance(o.get('EventID'),(int,float)): evento(str(int(o['EventID'])))
        for k,v in o.items():
            if k=='Name' and isinstance(v,str) and v in RM: pon_mod(v)
            sigue(v)
    elif isinstance(o,list):
        for v in o: sigue(v)
SUM=collections.Counter()
def summon(o):
    SUM[json.dumps({k:v for k,v in o.items() if k not in('t',)},ensure_ascii=False)[:300]]+=1
def evento(i):
    if i in OUT['be'] or i in PK['be'] or i not in BEc: return
    b=BEc[i]; r={'n':tx(b.get('BattleEventName')),'es':tx(b.get('BattleEventName'),'ES'),'sub':b.get('EventSubType'),'team':b.get('Team'),'spd':V(b.get('Speed')),'ab':[a for a in b.get('AbilityList',[]) if '_Camera' not in a],'ov':[[p['PropertyType'],V(p.get('Value'))] for p in b.get('OverrideProperty',[])],'p':PV(b.get('ParamList')),'bar':b.get('BEActionBarType',0)}
    d=BED.get(i); OUT['be'][i]=r
    if d and d.get('Config') and os.path.exists(ROOT+'/'+d['Config']):
        c=ccfg(d['Config']); r['dyn']=c['dyn']; r['sa']=c['sa']; r['sl']=c['sl']; r['ab']=sorted(set(r['ab'])|set(c['ab']))
        r['sk']={BES[k]['SkillTriggerKey']:{'p':[PV(BES[k].get('ParamList'))]} for k in d.get('SkillIDList',[]) if k in BES}
        for s in c['sl'].values():
            if s.get('EntryAbility'): pon_ab(s['EntryAbility'])
    for a in r['ab']: pon_ab(a)
def enemigo(i):
    if str(i) in OUT['en'] or i not in MCF: return
    m=MCF[i]; t=MTT[m['MonsterTemplateID']]; c=ccfg(t['JsonConfig']); g=lambda a,b:V(t.get(a))*(V(m.get(b)) if m.get(b) is not None else 1)
    raw=J(ROOT+'/'+t['JsonConfig']); cv={k:(V(x) if not isinstance(x,(str,list)) else x) for k,x in (raw.get('CustomValues') or {}).items()}
    for x in m.get('CustomValues') or []:
        z=list(x.values()); k=next((q for q in z if isinstance(q,str)),None); q=next((q for q in z if not isinstance(q,str)),None)
        if k: cv[k]=V(q)
    for k in cv: B.H.setdefault(h(k),k)
    sk={}
    for s in m['SkillList']:
        if s in MSK:
            x=MSK[s]; sk.setdefault(x['SkillTriggerKey'],{'id':s,'n':tx(x.get('SkillName')),'es':tx(x.get('SkillName'),'ES'),'p':[PV(x.get('ParamList'))],'at':x.get('AttackType') or 'Normal','sp':0,'hit':V(x.get('SPHitBase')),'ph':x.get('PhaseList') or [],'dr':V(x.get('DelayRatio',1)),'el':EL.get(x.get('DamageType'),''),'eff':''})
    OUT['en'][str(i)]={'n':tx(m['MonsterName']),'es':tx(m['MonsterName'],'ES'),'cfg':c,'sk':sk,'cv':cv,
      'tag':m.get('CustomValueTags') or [],'sum':m.get('SummonIDList') or [],'tid':m['MonsterTemplateID'],'uid':(t.get('TemplateGroupID') or m['MonsterTemplateID'])//10,'rank':t['Rank'],'base':{'hp':g('HPBase','HPModifyRatio'),'atk':g('AttackBase','AttackModifyRatio'),'def':g('DefenceBase','DefenceModifyRatio'),'spd':g('SpeedBase','SpeedModifyRatio')+V(m.get('SpeedModifyValue')),'tough':(g('StanceBase','StanceModifyRatio')+V(m.get('StanceModifyValue')))/3,'n':t.get('StanceCount',1),'er':V(t.get('StatusResistanceBase')),'init':V(t.get('InitialDelayRatio',1))},
      'weak':[EL[x] for x in m['StanceWeakList']],'res':{EL[x['DamageType']]:V(x['Value']) for x in m['DamageTypeResistance']},'dbr':[x.get('Key') if isinstance(x,dict) else x for x in m.get('DebuffResist') or []]}
    try: q=EN.Lector(i); OUT['en'][str(i)]['lg']=q.logica()
    except Exception as ex: falta['ia %s %r'%(i,ex)]+=1
    for a in c['ab']: pon_ab(a)
    for q in c['sa'].values():
        for a in q: pon_ab(a)
    for s in c['sl'].values():
        if s.get('EntryAbility'): pon_ab(s['EntryAbility'])
    for s in list(m.get('SummonIDList') or [])+[int(q) for q in cv.values() if isinstance(q,(int,float)) and q>100000]: enemigo(s)
def tiene(i,t):
    vis=set(); q=OUT['en'][str(i)]
    def w(o):
        if isinstance(o,dict):
            if o.get('t')==t: return True
            return any(w(x) for x in o.values())
        if isinstance(o,list): return any(w(x) for x in o)
        if isinstance(o,str) and o not in vis:
            vis.add(o); return any(o in OUT[k] and w(OUT[k][o]) for k in('ab','mod','tpl'))
        return False
    return w(q['cfg'])
if __name__=='__main__':
    for i in ids: enemigo(i)
    txt=json.dumps(OUT,ensure_ascii=False)
    for _ in range(3):
        for n in ALI:
            if n not in OUT['alias'] and n not in PK['alias'] and re.search(r'\b'+re.escape(n)+r'\b',txt): OUT['alias'][n]=ALI[n]; txt+=json.dumps(ALI[n],ensure_ascii=False)
    for i in OUT['en']:
        if tiene(i,'SetMonsterPhase'): OUT['en'][i]['fas']=1
    OUT['tdyn']={k:v for k,v in B.TDYN.items() if k in OUT['tpl']}
    s=json.dumps(OUT,ensure_ascii=False,separators=(',',':')); open(R0+'/dist/en.json','w',encoding='utf8').write(s)
    print(len(OUT['en']),'enemigos',len(OUT['ab']),'ab',len(OUT['mod']),'mod',len(OUT['tpl']),'tpl',len(OUT['be']),'be',round(len(s)/1e6,2),'MB'); print(list(falta.items())[:20])
    for k,v in SUM.most_common(25): print(v,k)
