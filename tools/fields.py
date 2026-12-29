import sys,json,glob,collections
sys.path.insert(0,'tools'); from gx import *
F=collections.defaultdict(lambda:[0,collections.OrderedDict()])
def walk(o):
    if isinstance(o,dict):
        t=ty(o)
        if t and t not in VIS and t not in('TargetAlias','AttackData','ByAnd','ByAny','ByNot'):
            F[t][0]+=1
            for k,v in o.items():
                if k=='$type' or k in VISKEYS: continue
                c=F[t][1].setdefault(k,collections.Counter())
                if isinstance(v,bool): c[str(v)]+=1
                elif isinstance(v,(int,float)): c['#']+=1
                elif isinstance(v,str): c[v if len(v)<34 else v[:20]+'..']+=1
                elif isinstance(v,list): c['[%s]'%(ty(v[0]) if v and isinstance(v[0],dict) else (v[0] if v and isinstance(v[0],str) else ''))[:30]]+=1
                elif isinstance(v,dict): c['{%s}'%(ty(v) or ('expr' if ('IsDynamic' in v) else ','.join(list(v)[:3])))]+=1
        for v in o.values(): walk(v)
    elif isinstance(o,list):
        for v in o: walk(v)
fs=[]
for p in ['ConfigAbility/Avatar/*.json','ConfigAbility/Avatar/Advanced/*.json','ConfigAbility/Avatar/GlobalSkill/*.json','ConfigAbility/Servant/*.json','ConfigAbility/Equip/*.json','ConfigAbility/EquipmemtAbility.json','ConfigAbility/RelicAbility.json','ConfigGlobalModifier/GlobalModifier.json','ConfigGlobalModifier/*Avatar*.json','ConfigGlobalModifier/*Common*.json','ConfigGlobalModifier/GlobalModifier_Reference.json','ConfigGlobalTaskListTemplate/GlobalTaskListTemplate.json']:
    fs+=[f for f in glob.glob(ROOT+'/Config/'+p) if 'WhiteBox' not in f and 'layout' not in f]
for f in fs: walk(json.load(open(f)))
for t,(n,ks) in sorted(F.items(),key=lambda x:-x[1][0]):
    print(f'{n} {t}: '+' | '.join(k+'='+','.join(f'{a}' for a,b in c.most_common(int(sys.argv[1]) if k not in('Event',) else 5)) for k,c in ks.items()))
