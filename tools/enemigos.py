"""Lee las habilidades y la IA de un enemigo desde los datos del juego y las deja en el formato de la hoja Enemigos.
habilidades: texto oficial y golpe resumido. logica: golpes por fase (guion de combate) y árbol de decisiones de su IA."""
import json,os,re,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from salas import *; import gx
SK={x['SkillID']:x for f in('MonsterSkillConfig','MonsterSkillUniqueConfig') for x in L(f)}
EN_EL={'Thunder':'Lightning'}; elem=lambda e:EN_EL.get(e,e) or ''
def limpio(s): return re.sub(r'</?(?:color|unbreak|u|i|size)[^>]*>','',s or '').replace('\\n','\n')
def cfgfile(rel):
    p=os.path.join(ROOT,rel); return json.load(open(p,encoding='utf8')) if rel and os.path.exists(p) else None
T=lambda o:(o or {}).get('$type','').split('.')[-1] if isinstance(o,dict) else ''
def clave(q):
    if isinstance(q,dict): return q.get('Value') or gx.NAMES.get(q.get('Hash')) or f"~{q.get('Hash')}"
    return q
AB={}
def abilities():
    if AB: return AB
    import glob
    for f in glob.glob(ROOT+'/Config/ConfigAbility/Monster/*.json')+glob.glob(ROOT+'/Config/ConfigAbility/Common*.json')+glob.glob(ROOT+'/Config/ConfigAbility/Monster*.json'):
        try: d=json.load(open(f,encoding='utf8'))
        except Exception: continue
        for a in d.get('AbilityList') or []: AB.setdefault(a.get('Name'),a)
    return AB
class Lector:
    limpia=None # la pone enemigos_guion.py: compila la condición al formato del motor
    def __init__(s,mid):
        s.m=MC[mid]; s.q=MT[s.m['MonsterTemplateID']]; s.ids=[i for i in s.m['SkillList'] if i in SK and SK[i].get('SkillName')]
        s.cfg=cfgfile(s.q['JsonConfig']) or {}; s.par={}
        for i in s.ids: s.par.setdefault(SK[i]['SkillTriggerKey'],[v(p) for p in SK[i].get('ParamList',[])])
        s.dyn={int(k):x.get('ReadInfo') for k,x in ((s.cfg.get('DynamicValues') or {}).get('Floats') or {}).items() if x.get('ReadInfo')}
        s.ent={x['Name']:x for x in s.cfg.get('SkillList') or []}; s.abn=abilities()
    def num(s,o):
        """valor de una expresión; None si depende de algo del combate"""
        if o is None: return None
        if isinstance(o,(int,float)): return o
        if 'PostfixExpr' in o:
            st=[]
            try:
                for q in gx.rpn(o['PostfixExpr']):
                    k=q[0]
                    if k=='c': st.append(q[1])
                    elif k=='d':
                        r=s.dyn.get(q[1]); 
                        if not r or r.get('Type')!='SkillParam': return None
                        P=s.par.get(r.get('TriggerKey'),[]); i=r.get('Index',0)
                        if i>=len(P): return None
                        st.append(P[i])
                    elif k=='neg': st[-1]=-st[-1]
                    elif k in '+-*/': b=st.pop(); a=st.pop(); st.append(a+b if k=='+' else a-b if k=='-' else a*b if k=='*' else a/b if b else 0)
                    else: return None
            except Exception: return None
            return st[-1] if st else None
        if 'FixedValue' in o: return gx.fnum(o['FixedValue'])
        if o.get('IsDynamic') is False: return 0
        if set(o)=={'Value'}: return s.num(o['Value']) if isinstance(o['Value'],dict) else o['Value']
        return None
    def tgt(s,q,skill):
        a=(q.get('Alias') or '') if isinstance(q,dict) else str(q or ''); seq=''
        if isinstance(q,dict) and q.get('Sequence'): seq=json.dumps(q['Sequence']); a=q['Sequence'][0].get('Alias') or ''
        ti=(s.ent.get(skill) or {}).get('TargetInfo') or {}
        if re.search('Caster|DarkTeam|Teammate|TeamMember|Summon|LevelEntity|_Self|PartEntity|ModifierOwner|Param',a): return None
        if re.search('TargetIndex|TargetTake|Shuffle|Random',seq): return 'target'
        if re.search('AllEnemy|AllLightTeam',a): return 'enemies'
        if 'RightEntity' in a: return None # el par izquierda/derecha ya cuenta como «adyacentes»
        if re.search('Adjoin|LeftEntity|SubTarget',a): return 'adjacent'
        if re.search('AbilityTarget|SkillTarget|ProjectileHit|_Target',a): return 'enemies' if ti.get('TargetType') in('AllEnemy','AllLightTeam') and 'EntityList' in a else 'target'
        return None
    def pred(s,p,ph):
        """True/False si depende solo de la fase; None si no"""
        t=T(p)
        if t=='ByCompareMonsterPhase':
            n=s.num(p.get('CompareValue')); n=n if n is not None else v(p.get('PhaseValue')) or p.get('Phase') or 1; c=p.get('CompareType','Equal'); r={'Equal':ph==n,'NotEqual':ph!=n,'Greater':ph>n,'GreaterEqual':ph>=n,'Less':ph<n,'LessEqual':ph<=n}.get(c); return (not r) if p.get('Inverse') else r
        if t=='ByAnd':
            r=[s.pred(x,ph) for x in p.get('PredicateList',[])]; return False if False in r else True if r and all(x is True for x in r) else None
        if t=='ByAny':
            r=[s.pred(x,ph) for x in p.get('PredicateList',[])]; return True if True in r else False if r and all(x is False for x in r) else None
        if t=='ByNot': r=s.pred(p.get('Predicate'),ph); return None if r is None else not r
        return None
    def walk(s,Ls,o,skill,ph,vis,rep=1):
        for t in Ls or []:
            k=T(t)
            if k=='DamageByAttackProperty':
                A=t.get('AttackProperty') or {}; pc=s.num(A.get('DamagePercentage')); hs=s.num(A.get('HitSplitRatio')) if A.get('HitSplitRatio') else 1; pc=pc*(hs or 1) if pc else pc; g=s.tgt(t.get('TargetType'),skill)
                if pc and g: o['hits']+= [dict(t=g,pct=round(pc,4),el=elem((A.get('DamageType') or {}).get('DamageType')),sp=s.num(A.get('SPHitRatio')) or 0)]*rep
            elif k=='AddModifier':
                g=s.tgt(t.get('TargetType'),skill); n=t.get('ModifierName'); n=n.get('Value') if isinstance(n,dict) else n
                if g and n: o['mods'].append([g,str(n).replace('_',' '),s.num(t.get('LifeTime')),s.num(t.get('Chance'))])
            elif k in('ModifyActionDelay','SetActionDelay'):
                g=s.tgt(t.get('TargetType'),skill); x=s.num(t.get('AddNormalizedValue') or t.get('NormalizedValue'))
                if g and x: o['delay' if x>0 else 'adv'].append([g,abs(x)])
            elif k=='TriggerAbility':
                n=t.get('AbilityName'); n=n.get('Value') if isinstance(n,dict) else n
                if n and not re.search('Camera|_Insert',n) and n in s.abn and n not in vis: s.walk(s.abn[n].get('OnStart'),o,skill,ph,vis|{n},rep)
            elif k=='PredicateTaskList':
                r=s.pred(t.get('Predicate'),ph)
                if r is not None: s.walk(t.get('SuccessTaskList' if r else 'FailedTaskList'),o,skill,ph,vis,rep)
                else: # rama desconocida: la que más pega
                    B=[]
                    for q in ('SuccessTaskList','FailedTaskList'): z=nuevo(); s.walk(t.get(q),z,skill,ph,vis,rep); B.append(z)
                    b=max(B,key=lambda z:(sum(h['pct'] for h in z['hits']),len(z['mods']))); [o[c].extend(b[c]) for c in o]
            elif k=='LoopExecuteTaskList':
                n=s.num(t.get('MaxLoopCount')); s.walk(t.get('TaskList'),o,skill,ph,vis,rep*max(1,min(12,int(n or 1))))
            elif k=='LoopExecuteTaskListWithInterval': s.walk(t.get('TaskList'),o,skill,ph,vis,rep*max(1,min(12,int(s.num(t.get('MaxLoopCount')) or 1))))
            else:
                for q in ('TaskList','OnProjectileHit','OnHit','OnAbort'):
                    if q!='OnAbort' and isinstance(t.get(q),list): s.walk(t[q],o,skill,ph,vis,rep)
    def fases(s): return max([max(SK[i].get('PhaseList') or [1]) for i in s.ids] or [1])
    def skills(s):
        out={}; F=s.fases()
        for i in s.ids:
            x=SK[i]; k=x['SkillTriggerKey']; P={}
            e=(s.ent.get(k) or {}).get('EntryAbility')
            if not k.startswith('Passive') and e in s.abn:
                for ph in range(1,max(2,F)+1):
                    o=nuevo(); s.walk(s.abn[e].get('OnStart'),o,k,ph,{e}); o={c:z for c,z in o.items() if z}
                    if o: P[str(ph)]=o
            out.setdefault(k,dict(id=i,name=tx(x['SkillName']),nameEs=tx(x['SkillName'],ES),phases=P,sp=v(x.get('SPHitBase')),threat=bool(x.get('IsThreat')),pl=x.get('PhaseList') or [1]))
        return out
    # ----- IA -----
    def cnd(s,p,neg=False):
        t=T(p); inv=bool(p.get('Inverse'))^neg; CT={'Equal':'=','NotEqual':'!=','Greater':'>','GreaterEqual':'>=','Less':'<','LessEqual':'<='}; op=CT.get(p.get('CompareType','Equal'),'=')
        key=clave
        if t=='ByAnd': return [c for x in p.get('PredicateList',[]) for c in s.cnd(x,inv)] if not inv else [['or',[s.cnd(x,True) for x in p.get('PredicateList',[])],False]]
        if t=='ByAny': return [['or',[s.cnd(x) for x in p.get('PredicateList',[])],inv]]
        if t=='ByNot': return s.cnd(p.get('Predicate') or {},not inv)
        if t=='ByCompareDynamicValue': n=s.num(p.get('CompareValue')); return [['v',str(key(p.get('DynamicKey'))),op,n,inv]]
        if t=='ByCompareMonsterPhase': n=s.num(p.get('CompareValue')); return [['ph',op,n if n is not None else v(p.get('PhaseValue')) or 1,inv]]
        if t=='ByIsContainModifier' and s.limpia and 'OneMore' not in str(key(p.get('ModifierName'))): return [['pred',s.limpia(p),neg]]
        if t=='ByIsContainModifier': q=p.get('TargetType'); q=q.get('Alias','') if isinstance(q,dict) else ''; return [['mod',str(key(p.get('ModifierName'))).replace('_',' '),q if q and q!='Caster' else 'self',inv]]
        if t=='ByRandomChance': return [['rnd',s.num(p.get('Chance')),inv]]
        if s.limpia and t and t not in('ByCompareSkillUsageLimit',): return [['pred',s.limpia(p),neg]] # el resto lo evalúa el mismo intérprete que usan los personajes
        if t in('ByCompareCharacterNumber','ByCompareAliveEnemyNumber'): q=p.get('TargetType'); return [['n',op,s.num(p.get('CompareValue')),(q.get('Alias') if isinstance(q,dict) else q) or None,inv]]
        return [['?',t,inv]] if t else []
    def tareas(s,Ls,d,cs):
        """d: {set,cset,usa:[(condiciones,habilidad)]}. cs = condiciones de la rama actual."""
        for t in Ls or []:
            k=T(t); key=clave(t.get('DynamicKey'))
            if k in('DefineDynamicValue','SetDynamicValue','SetDynamicValueByAddValue'):
                w=t.get('ResetValue') if k=='DefineDynamicValue' else t.get('AddValue') if k.endswith('AddValue') else t.get('Value'); e=[str(key),'+' if k.endswith('AddValue') else '=',s.num(w)]
                if e[2] is None: continue
                (d['cset'].append([cs,[e]]) if cs else d['set'].append(e))
            elif k=='UseSkill': d['usa'].append((cs,t.get('SkillName')))
            elif k=='PredicateTaskList': p=t.get('Predicate') or {}; s.tareas(t.get('SuccessTaskList'),d,cs+s.cnd(p)); s.tareas(t.get('FailedTaskList'),d,cs+s.cnd(p,True))
            elif isinstance(t.get('TaskList'),list): s.tareas(t['TaskList'],d,cs)
    def ia(s):
        a=cfgfile(s.m.get('OverrideAIPath') or s.q.get('AIPath')); 
        if not a: return None
        vars={}; dec=[]
        for x in a.get('VariableList') or []:
            if T(x)=='AIVariableFloat' or T(x)=='AIVariableInt': vars[x['Name']]=gx.fnum(x.get('Value')) or 0
        def flat(L,cg=()): # los grupos de decisiones llevan su propia condición (casi siempre la fase del jefe): la heredan todas sus decisiones
            for d in L or []:
                if T(d)=='AIStepperDecisionGroupConfig' or 'DecisionList' in d:
                    g=list(cg)
                    for x in d.get('ConsiderAxisList') or []:
                        if x.get('Predicate'): g+=s.cnd(x['Predicate'])
                    yield from flat(d.get('DecisionList'),g)
                else: yield d,list(cg)
        seq=s.m.get('OverrideAISkillSequence') or s.q.get('AISkillSequence') or []
        if seq and 'Sequence' in (s.m.get('OverrideAIPath') or s.q.get('AIPath')):
            K=[SK[q].get('SkillTriggerKey') if isinstance(q,int) and q in SK else next((SK[z]['SkillTriggerKey'] for z in q.values() if z in SK),None) if isinstance(q,dict) else q for q in seq]; K=[k for k in K if k]
            for i,k in enumerate(K,1): dec.append(dict(n=f'Seq{i}',c=[['v','SeqStep','=',i,False]],sc=1,set=[['SeqStep','=',i%len(K)+1]],s=k))
            if dec: return dict(vars={'SeqStep':1},dec=dec)
        for d,cg in flat(a.get('DecisionList')):
            o=dict(set=[],cset=[],usa=[]); r=d.get('RootTask') or {}; s.tareas([r] if 'TaskList' not in r else r['TaskList'],o,[]); c=list(cg); sc=0
            for x in d.get('ConsiderAxisList') or []:
                if x.get('Predicate'): c+=s.cnd(x['Predicate'])
                elif T(x)=='CheckSkillUsabilityAxis': c.append(['usable',x.get('SkillName')])
                sc=max(sc,gx.fnum(x.get('SuccessScore')) or 0) if x.get('SuccessScore') else sc
            U=[]; 
            for cs,k in o['usa']:
                if k and not any(u[1]==k for u in U): U.append((cs,k))
            sc=sc or 1
            for n,(cs,k) in enumerate(U): # la última rama queda sin condición extra y con puntaje apenas menor: siempre hay una acción
                e=dict(n=d.get('DecisionName') or f'D{len(dec)+1}',c=c+(cs if n<len(U)-1 else []),sc=round(sc-0.0001*n,4),s=k)
                if o['set']: e['set']=o['set']
                if o['cset']: e['cset']=o['cset']
                dec.append(e)
        ks={x[0] for d in dec for x in d.get('set',[])}|{c[1] for d in dec for c in d['c'] if c[0]=='v'}
        def ini(Ls):
            for t in Ls or []:
                if T(t) in('DefineDynamicValue','SetDynamicValue') and clave(t.get('DynamicKey')) in ks:
                    n=s.num(t.get('ResetValue') or t.get('Value')); 
                    if n is not None: vars.setdefault(clave(t.get('DynamicKey')),n)
        for n in (s.cfg.get('AbilityList') or [])+[x.get('EntryAbility') for x in s.ent.values() if x.get('UseType')=='Passive']:
            if n in s.abn: ini(s.abn[n].get('OnAdd')); ini(s.abn[n].get('OnStart'))
        return dict(vars=vars,dec=dec) if dec else None
    def logica(s):
        o=dict(skills=s.skills(),init=v(s.q['InitialDelayRatio']) if s.q.get('InitialDelayRatio') else 1,phases=s.fases()); a=s.ia()
        if a: o['ai']=a
        return o
    def habilidades(s):
        out=[]
        for i in s.ids:
            x=SK[i]; d=limpio(tx(x.get('SkillDesc'))); P=[v(p) for p in x.get('ParamList',[])]
            dm=bool(re.search(r'\bDMG\b.{0,40}\b(to|on)\b|deal\w* .{0,60}DMG',d)) and not re.search(r'DMG to friendly',d) and x['SkillTriggerKey'].startswith('Skill')
            sh='bounce' if re.search(r'random',d) and re.search(r'multiple|times|bounce|instances',d,re.I) else 'aoe' if re.search(r'\ball (?:targets|allies|ally|enem)',d) else 'blast' if 'adjacent' in d else 'st'
            dl=0
            if dm and re.search(r'delay(?:s|ing)? .{0,40}action|action delay',d,re.I): dl=next((p for p in P[1:] if 0<p<1),0)
            out.append(dict(mult=(P[:1] or [0])[0] if dm else 0,shape=sh,delay=dl,energy=v(x.get('SPHitBase')) or 10,elem=elem(x.get('DamageType')),name=tx(x['SkillName']),nameEs=tx(x['SkillName'],ES),type='Normal',desc=d,descEs=limpio(tx(x.get('SkillDesc'),ES))))
        return out
def nuevo(): return dict(hits=[],mods=[],delay=[],adv=[])
if __name__=='__main__': print(json.dumps(Lector(int(sys.argv[1])).logica(),ensure_ascii=False,indent=1))
