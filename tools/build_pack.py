"""Compila los guiones de combate del juego a un paquete compacto (dist/pack.json).
Uso: python3 tools/build_pack.py     (requiere tbgd/ = TurnBasedGameData)
Quita lo visual (cámaras, animaciones, sonidos), convierte las expresiones a texto y nombra las variables."""
import json,glob,os,re,sys,collections
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
import gx
from gx import *
CFG=ROOT+'/Config/'; XL=ROOT+'/ExcelOutput/'
def L(f):
    d=json.load(open(XL+f+'.json')); return d if isinstance(d,list) else list(d.values())
J=lambda p:json.load(open(p))
# ---------- nombres de variables ----------
files=[]
for p in ['ConfigAbility/Avatar/*.json','ConfigAbility/Avatar/Advanced/*.json','ConfigAbility/Avatar/GlobalSkill/*.json','ConfigAbility/Servant/*.json','ConfigAbility/Equip/*.json',
          'ConfigGlobalModifier/*.json','ConfigGlobalTaskListTemplate/GlobalTaskListTemplate.json','ConfigAbility/Common_Additional_Ability.json','ConfigAbility/BattleEvent/*.json','ConfigAbility/Level/Level_BattleCommonRule_Ability.json']:
    files+=sorted(glob.glob(CFG+p))
files=[f for f in dict.fromkeys(files) if 'layout' not in f and 'WhiteBox' not in f]
cfgs=sorted(glob.glob(CFG+'ConfigCharacter/Avatar/*.json')+glob.glob(CFG+'ConfigCharacter/Avatar/Advanced/*.json')+glob.glob(CFG+'ConfigCharacter/Servant/*.json')+glob.glob(CFG+'ConfigCharacter/BattleEvent/*.json'))
cfgs=[f for f in cfgs if 'layout' not in f]
strs=set('Rank01 Rank02 Rank03 Rank04 Rank05 Rank06 ExRank01'.split()); RAW={}
def ws(o):
    if isinstance(o,dict):
        for k,v in o.items():
            if len(k)<90: strs.add(k)
            if isinstance(v,str):
                if len(v)<90: strs.add(v)
            else: ws(v)
    elif isinstance(o,list):
        for v in o:
            if isinstance(v,str): strs.add(v)
            else: ws(v)
for f in files+cfgs: RAW[f]=J(f); ws(RAW[f])
# vocabulario probable para variables sin nombre: Skill02_P1_DamagePercentage…
voc=set()
for s in list(strs):
    m=re.match(r'^(?:#|_)?(Skill\w*?|SkillTree_Point\w\d|SkillRank_\w*Rank\d\d|SkillP01|SkillMaze)_P(\d+)_(\w+)$',s)
    if m: voc.add(m.group(3))
voc|=set('DamagePercentage Value Ratio StanceDamage AddValue LifeTime Chance MaxLayer Count'.split())
pre=['Skill%s'%x for x in '01 02 03 04 05 11 12 13 14 21 22 23 24 31 32 33 41 42 51 52 53 P01 P02 P03 P04 Maze'.split()]+['SkillTree_PointB%d'%i for i in(1,2,3)]+['SkillTree_Point0%d'%i for i in range(1,10)]+['SkillRank_Rank0%d'%i for i in range(1,7)]+['SkillRank_ExRank01']
for a in pre:
    for i in range(1,11):
        for b in voc: strs.add(f'{a}_P{i}_{b}')
H={}
for s in sorted(strs,key=lambda s:(-len(s),s)): H[h(s)]=s
gx.NAMES=H
UN=collections.Counter()
def nm(x):
    if x in H: return H[x]
    UN[x]+=1; return '~'+str(x)
FNH={h(k):k for k in 'min max floor ceil round clamp abs mod pow int'.split()}
def expr(o):
    """expresión -> número o texto infijo; las variables van como «nombre»"""
    if o is None: return None
    if isinstance(o,(int,float)): return o
    if 'PostfixExpr' in o:
        st=[]
        for q in rpn(o['PostfixExpr']):
            k=q[0]
            if k=='c': st.append(repr(q[1]))
            elif k=='d': st.append(('fn',FNH[q[1]]) if q[1] in FNH else '«'+nm(q[1])+'»')
            elif k=='f':
                a=[st.pop() for _ in range(q[1])][::-1]; f=st.pop(); st.append(f"{f[1]}({','.join(a)})")
            elif k=='neg': st[-1]=f'(-{st[-1]})'
            elif k=='?': b=st.pop(); a=st.pop(); c=st.pop(); st.append(f'({c}?{a}:{b})')
            elif k=='mod': b=st.pop(); a=st.pop(); st.append(f'mod({a},{b})')
            else: b=st.pop(); a=st.pop(); st.append(f'({a}{k}{b})')
        s=st[-1]
        try: return float(s) if '«' not in s and '(' not in s else s
        except Exception: return s
    if 'FixedValue' in o:
        v=o['FixedValue']; v=v.get('Value',0) if isinstance(v,dict) else v; return v
    if 'IsDynamic' in o: return 0
    return None
KEEPTYPE=collections.Counter(); RI_=collections.Counter()
DROP=set('''SkillPerformFinishX MoveToTargetPosition OJIALLHOIBH EJLHBEGHAME MMBPCMGMMIH OEPOKOJHKEL LIMGBAHNNIK KFNMAKPOCCJ CIDMEPLLPIM ANNAJHLHKLD CNLIMBPHJNP NIDNKHHNCDD BALFAPGPFGA EGKMFINAFHB MFHGBPDJJPE
MABKFJCEPFH KLJDOJPBEJC BHJLLBNDCLL ACNFHAKPMIK AFGOLNPFJIF GBCBJOBGHNO SetDynamicValueClientOnly SetDynamicValueByPropertyClientOnly ChangeCharacterConfigParam ReduceActionDelay_X PerformDelayExecute SetSkillButtonAdditionalStatus
FBCGHKLKHJN AKNGLJOKHJN CAJDCGPFPBA FCCIDFIMONC LAPKGFCDPCD CNLIMBPHJNP SetEntityActionStateX TriggerDeathPerform AutoUseUltraSkillX RadialBlurCurveEffect SetDynamicValueInRangeX ShowBonusUIEffect LoadPartnerX SetTargetAlwaysAutoBattle'''.split())
def clean(o,key=None):
    if isinstance(o,list):
        r=[]
        for x in o:
            c=clean(x)
            if c is None: continue
            r.append(c)
        return r
    if not isinstance(o,dict): return o
    t=ty(o)
    if t in('FireProjectile','NewFireProjectile','FireWaveProjectile','MakeSuccess','TriggerAnimStateWithMove'):   # proyectiles: el golpe va dentro
        L_=clean(o.get('OnProjectileHit') or o.get('PerProjectileDamage') or o.get('Task') or [q for e in o.get('EventList',[]) for q in (e.get('TaskList') or e.get('EventTaskList') or [])] or [])
        if isinstance(L_,dict): L_=[L_]
        if not L_: return None
        KEEPTYPE[t]+=1; r={'t':'FireProjectile','L':L_}
        if o.get('TargetType') and t!='TriggerAnimStateWithMove' and t!='MakeSuccess': r['TargetType']=clean(o['TargetType'])
        if o.get('Count') is not None: r['Count']=clean(o['Count'])
        return r
    if t in VIS or t in DROP: return None
    if 'IsDynamic' in o or 'PostfixExpr' in o or set(o)=={'FixedValue'}: return expr(o)
    if set(o)=={'Value'}: return clean(o['Value'])                       # {Value: "nombre"}
    if set(o)=={'Hash'} : return nm(o['Hash'])
    if set(o)=={'EnumIndex','Value'}: return f"E{o['EnumIndex']}_{o['Value']}"
    r={}
    if t: r['t']=t; KEEPTYPE[t]+=1
    if t=='TargetAlias': return '@'+str(o.get('Alias'))
    for k,v in o.items():
        if k=='$type' or k in VISKEYS or k in('DisplayData','ShowUIMessageDelayTime','ShowUIMessageInternalTime','CustomOffset','IsShowUIMessageFromModel','UseFixedPosition','UIMessageInternalTime','TextmapID','Tip','ActionBarUIConfig','PhaseAnimConfig','PerformanceDelay','TriggerHitSound','Tag_X'): continue
        if k in('DynamicValues',) and isinstance(v,dict):
            if 'Floats' in v or v=={}:
                d={}
                for a,b in v.get('Floats',{}).items():
                    ri=b.get('ReadInfo',{}); ty_=ri.get('Type','None'); RI_[str(ty_)]+=1
                    d[nm(int(a))]=[ty_,ri.get('TriggerKey',''),ri.get('Index',0)] if ty_ not in('None','ClientOnly') else 0
                if d: r['dyn']=d
            else:
                r['DynamicValues']={a:clean(b) for a,b in v.items() if not isinstance(b,dict) or expr(b) is not None}
            continue
        c=clean(v,k)
        if c is None: continue
        r[k]=c
    if t=='PredicateTaskList':
        if not r.get('SuccessTaskList') and not r.get('FailedTaskList'): return None
    if t in('Retarget','LoopExecuteTaskList','LoopExecuteTaskListWithInterval','ConditionLoopExecuteTaskList','ConditionLoopExecuteTaskListWithInterval'):
        if not r.get('TaskList') and not r.get('FailedTaskList'): return None
    if t in('RandomConfig','SwitchCaseByDynamicValue','SwitchCase','SwitchCaseByAttackDamageType','SwitchCaseByTeammateCount'):
        def any_t(x):
            if isinstance(x,dict): return 't' in x or any(any_t(y) for y in x.values())
            return isinstance(x,list) and any(any_t(y) for y in x)
        if not any_t({k:v for k,v in r.items() if k!='t'}): return None
    return r
def mod(m):
    r=clean(m)
    cb={}
    for c in r.pop('_CallbackList',[]) or []:
        if c.get('CallbackConfig'): cb.setdefault(c['Event'],[]).append([c.get('Priority',0) if isinstance(c.get('Priority',0),(int,float)) else 0,c['CallbackConfig']])
    if cb: r['cb']=cb
    for k in('UIConfig','PerformTime','ModifierAffectedPreshowConfig'): r.pop(k,None)
    return r
TDYN={}
def tdy(t):
    x=clean({'DynamicValues':t.get('DynamicValues') or {}}) or {}; d=x.get('dyn')
    if d: TDYN[t['Name']]=d
PK={'ab':{},'mod':{},'tpl':{},'cfg':{},'alias':{},'ops':{}}
SRC={}; TOP=collections.Counter(); TK=collections.Counter()
def addfile(f):
    d=RAW[f]; b=os.path.basename(f)
    for a in d.get('AbilityList',[]):
        if '_Camera' in a['Name']: continue
        r={}
        for k in('OnAdd','OnStart','OnInsertAbort'):
            c=clean(a.get(k)) if a.get(k) else None
            if c: r[k]=c
        ti=a.get('TargetInfo') or {}
        if ti.get('TargetType'): r['tt']=ti['TargetType']
        if a.get('DynamicValues'):
            x=clean({'DynamicValues':a['DynamicValues']}); 
            if x.get('dyn'): r['dyn']=x['dyn']
        if a.get('Modifiers'): r['mods']={n:mod(m) for n,m in a['Modifiers'].items()}
        for t in a.get('TaskListTemplate') or []: tdy(t)
        if a.get('TaskListTemplate'): r['tpl']={t['Name']:clean(t.get('TaskList',[])) for t in a['TaskListTemplate']}
        PK['ab'][a['Name']]=r; SRC[a['Name']]=b
    for n,m in (d.get('GlobalModifiers') or {}).items(): PK['mod'][n]=mod(m)
    for n,m in (d.get('ModifierMap') or {}).items(): PK['mod'].setdefault(n,mod(m))
    for n,t in (d.get('GlobalTargetAlias') or {}).items(): PK['alias'][n]=clean(t)
    TOP.update(d.keys())
    for t in d.get('GlobalTemplates') or []:
        tdy(t); PK['tpl'][t['Name']]=clean(t.get('TaskList',[])); TK.update(t.keys())
    tl=d.get('TaskListTemplate') or d.get('GlobalTaskListTemplate') or []
    if isinstance(tl,list):
        for t in tl: tdy(t); PK['tpl'][t['Name']]=clean(t.get('TaskList',[]))
    elif isinstance(tl,dict):
        for n,t in tl.items(): PK['tpl'][n]=clean(t.get('TaskList',t) if isinstance(t,dict) else t)
SKIPAB=re.compile(r'Gluttony|AetherDivide|ElationBattle')
BE_KEEP=set()
for f in files:
    if ('/BattleEvent/' in f and 'StageAbility_Elation' not in f) or ('/Level/' in f and 'BattleCommonRule' not in f): continue
    if 'AetherDivide' in f: continue
    addfile(f)
al=J(CFG+'GlobalConfig/TargetAliasConfig.json')['AliasDict']; PK['alias'].update({k:clean(v) for k,v in al.items()})
PK['ops']={k:clean(v) for k,v in J(CFG+'GlobalConfig/TargetOperationConfig.json')['OperationDict'].items()}
pr=J(CFG+'GlobalConfig/PriorityConfig.json')['ConfigList']; PK['prio']={'act':pr['InsertActionPriority']['PriorityKeys'],'ab':pr['InsertAbilityPriority']['PriorityKeys']}
def ccfg(path):
    d=J(ROOT+'/'+path); r={}
    r['ab']=[a for a in d.get('AbilityList',[])]
    r['sa']={x['Skill']:[a for a in x.get('AbilityList',[]) if '_Camera' not in a] for x in d.get('SkillAbilityList',[])}
    x=clean({'DynamicValues':d.get('DynamicValues') or {}}); r['dyn']=x.get('dyn',{})
    r['sl']={}
    for s in d.get('SkillList',[]):
        nm=s['Name']; q=2 # el juego admite dos pasivas con el mismo nombre: se conservan las dos
        while nm in r['sl'] and r['sl'][nm].get('EntryAbility')!=s.get('EntryAbility'): nm='%s~%d'%(s['Name'],q); q+=1
        r['sl'][nm]={k:clean(s[k]) for k in s if k in('UseType','TargetInfo','EntryAbility','ControlSkillType','SkillType','SkillUseCondition','ChildSkillList','PrepareAbility','ComplexSkillAI','IsDamaging','UseCondition','SkillTag','CanUseCondition','Predicate','SubSkillList','IsSilence','IsCancelSkill','UsableConditions','SkillActualAttacker','Tags','PendingInsertAbilityPriority','InsertCondition')}
    ev=[k for k in d if k not in('$type',)]
    r['keys']=[k for k in ev if k not in('AnimEventConfigList','SomatoType','BuffPanelOffset','HitBoxWidth','HitBoxHeight','Location','SkillList','AbilityList','SkillAbilityList','DynamicValues','WeaponType')]
    return r
# ---------- Excel ----------
TM={l:J(ROOT+f'/TextMap/TextMap{l}.json') for l in('EN','ES')}
def xxh64(s):
    P1,P2,P3,P4,P5=11400714785074694791,14029467366897019727,1609587929392839161,9650029242287828579,2870177450012600261; M=(1<<64)-1
    b=s.encode(); n=len(b); rot=lambda x,r:((x<<r)|(x>>(64-r)))&M; i=0
    if n>=32:
        v=[(P1+P2)&M,P2,0,(-P1)&M]
        while i<=n-32:
            for j in range(4): v[j]=(rot((v[j]+int.from_bytes(b[i:i+8],'little')*P2)&M,31)*P1)&M; i+=8
        x=(rot(v[0],1)+rot(v[1],7)+rot(v[2],12)+rot(v[3],18))&M
        for w in v: x=((x^((rot((w*P2)&M,31)*P1)&M))*P1+P4)&M
    else: x=P5
    x=(x+n)&M
    while i<=n-8: x=(rot(x^((rot((int.from_bytes(b[i:i+8],'little')*P2)&M,31)*P1)&M),27)*P1+P4)&M; i+=8
    if i<=n-4: x=(rot(x^((int.from_bytes(b[i:i+4],'little')*P1)&M),23)*P2+P3)&M; i+=4
    while i<n: x=(rot(x^((b[i]*P5)&M),11)*P1)&M; i+=1
    x^=x>>33; x=(x*P2)&M; x^=x>>29; x=(x*P3)&M; x^=x>>32; return x
def tx(x,l='EN'):
    if x is None or x=='': return ''
    k=x['Hash'] if isinstance(x,dict) else xxh64(x)
    s=TM[l].get(str(k),''); s=re.sub(r'<unbreak>|</unbreak>|</?u>|</?color[^>]*>|</?i>|<a[^>]*>|</a>','',s).replace('\\n','\n'); return re.sub(r'\{RUBY_[BE]#?[^}]*\}|\{F#([^}]*)\}\{M#[^}]*\}|\{NICKNAME\}',lambda m:m.group(1) or ('Trailblazer' if 'NICK' in m.group(0) and l=='EN' else 'Trazacaminos' if 'NICK' in m.group(0) else ''),s)
V=lambda x:(x or {}).get('Value',0) if isinstance(x,dict) else (x or 0)
PV=lambda L_:[V(x) for x in L_ or []]
EL={'Physical':'Physical','Fire':'Fire','Ice':'Ice','Thunder':'Lightning','Wind':'Wind','Quantum':'Quantum','Imaginary':'Imaginary'}
PA={'Warrior':'Destruction','Rogue':'The Hunt','Mage':'Erudition','Shaman':'Harmony','Warlock':'Nihility','Knight':'Preservation','Priest':'Abundance','Memory':'Remembrance','Elation':'Elation'}
SK=collections.defaultdict(list)
for f in('AvatarSkillConfig','AvatarSkillConfigLD'):
    for x in L(f): SK[x['SkillID']].append(x)
SV=collections.defaultdict(list)
for x in L('AvatarServantSkillConfig'): SV[x['SkillID']].append(x)
RK={x['RankID']:x for f in('AvatarRankConfig','AvatarRankConfigLD') for x in L(f)}
TR=collections.defaultdict(list)
for f in('AvatarSkillTreeConfig','AvatarSkillTreeConfigLD'):
    for x in L(f): TR[(x['AvatarID'],x.get('EnhancedID',0))].append(x)
PROM=collections.defaultdict(list)
for f in('AvatarPromotionConfig','AvatarPromotionConfigLD'):
    for x in L(f): PROM[x['AvatarID']].append(x)
ENH={x['AvatarID']:x for x in L('AvatarConfigEnhanced')}
def skills(ids,S,cfgsa):
    r={}
    for i in ids:
        rows=sorted(S.get(i,[]),key=lambda x:x['Level'])
        if not rows: continue
        a=rows[-1]; tk=a.get('SkillTriggerKey') or f'M{i}'
        r[tk]={'id':i,'n':tx(a.get('SkillName')),'es':tx(a.get('SkillName'),'ES'),'d':tx(a.get('SkillDesc')),'des':tx(a.get('SkillDesc'),'ES'),'at':a.get('AttackType') or a.get('SkillCategory') or '','eff':a.get('SkillEffect',''),'max':a['MaxLevel'],
               'p':[PV(x['ParamList']) for x in rows],'sp':V(a.get('SPBase')),'spn':V(a.get('SPNeed')),'st':PV(a.get('ShowStanceList')),'bp':V(a.get('BPNeed')) if a.get('BPNeed') is not None else -1,'bpa':V(a.get('BPAdd')),'cd':a.get('CoolDown',-1),'dr':V(a.get('DelayRatio',1)),'ic':a.get('SkillIcon','').split('/')[-1],'tag':tx(a.get('SkillTag')),'tagEs':tx(a.get('SkillTag'),'ES')}
    return r
def tree(rows):
    r={}
    for x in rows:
        if x['Level']!=x['MaxLevel'] and x['PointType']!=2: pass
        k=x.get('PointTriggerKey') or ''
        e={'id':x['PointID'],'ty':x['PointType'],'ab':x.get('AbilityName') or '','p':PV(x.get('ParamList')),'st':[[s['PropertyType'],V(s['Value'])] for s in x.get('StatusAddList',[])]}
        if x['PointType']==3 or (x['PointType'] not in(1,2)): e.update({'n':tx(x.get('PointName')),'es':tx(x.get('PointName'),'ES'),'d':tx(x.get('PointDesc')),'des':tx(x.get('PointDesc'),'ES'),'ic':x.get('IconPath','').split('/')[-1]})
        if x['PointType']==2: e['sk']=x.get('LevelUpSkillID')
        r[(k or 'P')+'|'+str(x['PointID'])]=e
    return list({'k':k.split('|')[0],**v} for k,v in r.items())
def ranks(ids):
    r=[]
    for i in ids:
        x=RK.get(i)
        if not x: continue
        r.append({'id':i,'r':x['Rank'],'k':nm(x['Trigger']['Hash']) if x.get('Trigger') else '','n':tx(x['Name']),'es':tx(x['Name'],'ES'),'d':tx(x['Desc']),'des':tx(x['Desc'],'ES'),'p':PV(x['Param']),'ab':x.get('RankAbility',[]),'add':x.get('SkillAddLevelList',{}),'ic':x.get('IconPath','').split('/')[-1]})
    return r
CH={}
def char(a,enh=None):
    i=a['AvatarID']; jp=(enh or a)['JsonPath']; rl=(enh or a)['RankIDList']; sl=(enh or a)['SkillList']; pr=sorted(PROM[i],key=lambda x:x.get('Promotion',0))[-1]
    c={'id':str(i),'n':tx(a['AvatarName']),'es':tx(a['AvatarName'],'ES'),'el':EL[a['DamageType']],'path':PA[a['AvatarBaseType']],'bt':a['AvatarBaseType'],'sub':a.get('SubAvatarTypeList',[]),'r':int(a['Rarity'][-1]),'sp':V((enh or a).get('SPNeed')),
       'base':{'hp':V(pr['HPBase'])+V(pr['HPAdd'])*79,'atk':V(pr['AttackBase'])+V(pr['AttackAdd'])*79,'def':V(pr['DefenceBase'])+V(pr['DefenceAdd'])*79,'spd':V(pr['SpeedBase']),'cr':V(pr['CriticalChance']),'cd':V(pr['CriticalDamage']),'agg':V(pr['BaseAggro'])}}
    c['cfg']=ccfg(jp); c['sk']=skills(sl,SK,c['cfg']['sa']); c['tr']=tree(TR.get((i,1 if enh else 0)) or TR[(i,0)]); c['rk']=ranks(rl); c['js']=os.path.basename(jp)
    c['ai']=(enh or a).get('AIPath','')
    return c
for a in L('AvatarConfig')+L('AvatarConfigLD'):
    if not a.get('Release',True) or a['AvatarID']>8900: continue
    CH[str(a['AvatarID'])]=char(a)
    if a['AvatarID'] in ENH: CH[str(a['AvatarID'])]['enh']=char(a,ENH[a['AvatarID']])
for x in L('AvatarUltraSkillConfig'):
    k=str(x['AvatarID'])
    if k in CH and x.get('UltraSkillType')=='SpecialSP': CH[k]['ssp']=1
exr={}
for x in L('AvatarExRankConfig'):
    v=list(x.values()); aid=next(z for z in v if isinstance(z,int) and str(z) in CH); ab=next((z for z in v if isinstance(z,list) and z and isinstance(z[0],str)),[]); p=next((z for z in v if isinstance(z,list) and z and isinstance(z[0],dict)),[])
    CH[str(aid)]['ex']={'k':'ExRank01','ab':ab,'p':PV(p),'n':tx(next(z for z in v if isinstance(z,str) and 'Name' in z)),'d':tx(next(z for z in v if isinstance(z,str) and 'Desc' in z)),'es':tx(next(z for z in v if isinstance(z,str) and 'Name' in z),'ES'),'des':tx(next(z for z in v if isinstance(z,str) and 'Desc' in z),'ES')}
SVT={}
for x in L('AvatarServantConfig'):
    k={a:b for a,b in x.items()}
    if x['ServantID']>30000 : pass
    SVT[str(x['ServantID'])]={'id':str(x['ServantID']),'n':tx(x['ServantName']),'es':tx(x['ServantName'],'ES'),'cfg':ccfg(x['Config']),'sk':skills(x.get('SkillIDList',[]) or [s for s in SV if s//100==x['ServantID']],SV,None),
        'raw':{a:(V(b) if isinstance(b,dict) and 'Value' in b else b) for a,b in x.items() if a not in('ServantName','HeadIcon','Config','AIPath','Prefab') and not str(b).startswith('SpriteOutput')}}
LC={}
EP=collections.defaultdict(list)
for x in L('EquipmentPromotionConfig'): EP[x['EquipmentID']].append(x)
ES=collections.defaultdict(list)
for x in L('EquipmentSkillConfig'): ES[x['SkillID']].append(x)
for e in L('EquipmentConfig'):
    if not e.get('Release',True): continue
    i=e['EquipmentID']; pr=sorted(EP[i],key=lambda x:x.get('Promotion',0))[-1]; sk=sorted(ES[e['SkillID']],key=lambda x:x['Level'])
    LC[str(i)]={'id':str(i),'n':tx(e['EquipmentName']),'es':tx(e['EquipmentName'],'ES'),'r':int(e['Rarity'][-1]),'path':PA[e['AvatarBaseType']],'bt':e['AvatarBaseType'],'base':{'hp':V(pr['BaseHP'])+V(pr['BaseHPAdd'])*79,'atk':V(pr['BaseAttack'])+V(pr['BaseAttackAdd'])*79,'def':V(pr['BaseDefence'])+V(pr['BaseDefenceAdd'])*79},
        'ab':sk[0]['AbilityName'] if sk else '','p':[PV(x['ParamList']) for x in sk],'st':[[[s['PropertyType'],V(s['Value'])] for s in x['AbilityProperty']] for x in sk],'d':tx(sk[0]['SkillDesc']) if sk else '','des':tx(sk[0]['SkillDesc'],'ES') if sk else '','sn':tx(sk[0]['SkillName']) if sk else '','snes':tx(sk[0]['SkillName'],'ES') if sk else ''}
SET={}
for x in L('RelicSetConfig'): SET[str(x['SetID'])]={'id':str(x['SetID']),'n':tx(x['SetName']),'es':tx(x['SetName'],'ES'),'planar':x.get('IsPlanarSuit',False) or x['SetID']>=300,'fx':{}}
def props(o):
    r=[]
    for p in o or []:
        vs=list(p.values()); a=next((v for v in vs if isinstance(v,str)),None); b=next((v for v in vs if not isinstance(v,str)),0); r.append([a,V(b)])
    return r
for x in L('RelicSetSkillConfig'):
    s=SET.get(str(x['SetID'])); 
    if s: s['fx'][str(x['RequireNum'])]={'ab':x.get('AbilityName',''),'p':PV(x.get('AbilityParamList')),'st':props(x.get('PropertyList')),'d':tx(x['SkillDesc']),'des':tx(x['SkillDesc'],'ES')}
PK.update({'ch':CH,'sv':SVT,'lc':LC,'set':SET,'brk':[V(x['BreakBaseDamage']) for x in sorted(L('AvatarBreakDamage'),key=lambda x:x['Level'])],'elb':[V(x.get(next(k for k in x if k!='Level'))) for x in sorted(L('ElationBasicLevelDamage'),key=lambda x:x['Level'])],
  'elsk':{str(x['ElationSkillID']):x.get('PriorityValue',0) for x in L('ElationSkill')},'ver':'4.8','tdyn':TDYN})
# ---------- eventos de batalla usados por personajes (Numby, Fuyuan, Rayo-Señor, cuentas atrás…) ----------
BEc={str(x['BattleEventID']):x for x in L('BattleEventConfig')}
used=set()
def finde(o):
    if isinstance(o,dict):
        if o.get('t')=='CreateBattleEvent' and isinstance(o.get('EventID'),(int,float)): used.add(str(int(o['EventID'])))
        for v in o.values(): finde(v)
    elif isinstance(o,list):
        for v in o: finde(v)
finde(PK['ab']); finde(PK['mod']); finde(PK['tpl'])
PK['be']={i:{'n':tx(BEc[i].get('BattleEventName')),'es':tx(BEc[i].get('BattleEventName'),'ES'),'sub':BEc[i].get('EventSubType'),'team':BEc[i].get('Team'),'spd':V(BEc[i].get('Speed')),'ab':[a for a in BEc[i].get('AbilityList',[]) if '_Camera' not in a],'ov':[[p['PropertyType'],V(p.get('Value'))] for p in BEc[i].get('OverrideProperty',[])],'p':PV(BEc[i].get('ParamList')),'bar':BEc[i].get('BEActionBarType',0)} for i in sorted(used|{'70001','70002'}) if i in BEc}
BED={}
for f in('BattleEventData','BattleEventDataLD'):
    if os.path.exists(XL+f+'.json'):
        for x in L(f): BED[str(x['BattleEventID'])]=x
BES={}
for f in('BattleEventSkillConfig','BattleEventSkillConfigLD'):
    if os.path.exists(XL+f+'.json'):
        for x in L(f): BES[x['SkillID']]=x
for i,b in PK['be'].items():
    d=BED.get(i); 
    if not d or not d.get('Config') or not os.path.exists(ROOT+'/'+d['Config']): continue
    c=ccfg(d['Config']); b['dyn']=c['dyn']; b['sa']=c['sa']; b['sl']=c['sl']; b['ab']=sorted(set(b['ab'])|set(c['ab']))
    b['sk']={BES[k]['SkillTriggerKey']:{'p':[PV(BES[k].get('ParamList'))]} for k in d.get('SkillIDList',[]) if k in BES}
# ---------- tipo de estado (beneficio / perjuicio), nombre e icono ----------
modn=set(PK['mod'])
for a in PK['ab'].values(): modn|=set(a.get('mods',{}))
PK['stt']={}
for f in('StatusConfig','StatusConfigLD','AvatarStatusConfig','AvatarStatusConfigLD','MonsterStatusConfig','AvatarEnhancedStatusConfig'):
    if not os.path.exists(XL+f+'.json'): continue
    for x in L(f):
        n=x.get('ModifierName')
        if n in modn: PK['stt'][n]=[{'Debuff':'D','Buff':'B'}.get(x.get('StatusType'),'O'),tx(x.get('StatusName')),tx(x.get('StatusName'),'ES'),x.get('StatusIconPath','').split('/')[-1],1 if x.get('CanDispel') else 0]
# modificadores por archivo: un mismo nombre puede existir en la versión normal y en la mejorada de un personaje
fi={b:i for i,b in enumerate(sorted(set(SRC.values())))}
for n,a in PK['ab'].items(): a['f']=fi[SRC[n]]
PK['fmod']=[{} for _ in fi]
for f in files:
    b=os.path.basename(f)
    if b in fi:
        for n,m in (RAW[f].get('GlobalModifiers') or {}).items():
            if n in PK['mod'] and json.dumps(PK['mod'][n])!=json.dumps(mod(m)): PK['fmod'][fi[b]][n]=mod(m)
json.dump({str(k):v for k,v in H.items()},open(os.path.join(os.path.dirname(ROOT),'names.json'),'w'))
os.makedirs('dist',exist_ok=True)
if __name__=='__main__':
    s=json.dumps(PK,ensure_ascii=False,separators=(',',':')); open('dist/pack.json','w').write(s)
    import gzip; print('pack',len(s)//1024,'KB · gzip',len(gzip.compress(s.encode(),9))//1024,'KB'); print({k:len(v) for k,v in PK.items() if hasattr(v,'__len__')})
    print({k:len(json.dumps(v,ensure_ascii=False))//1024 for k,v in PK.items()}); print('sin nombre',len(UN),UN.most_common(5)); print('BE',{k:v['n'] for k,v in PK['be'].items()}); print(TOP,TK); print(RI_); json.dump(KEEPTYPE,open('/tmp/keep.json','w'))
    print(sorted(CH,key=int)); 
